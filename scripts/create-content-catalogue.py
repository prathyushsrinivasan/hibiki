"""Build an offline review catalogue; nothing here enters the app bundle.

python -m pip install -r scripts/catalogue-requirements.txt
python scripts/create-content-catalogue.py --download

Sources are cached under artifacts/catalogue-cache. Output is written under
content/catalogue, including a filterable workbook. Frequency ranks refer to
OpenSubtitles tokens, not JLPT/HSK levels. Every new entry is an editorial
candidate. Text reuse rights and audio reuse rights are tracked separately.
"""

import argparse
import collections
import csv
import gzip
import hashlib
import io
import json
import pathlib
import re
import ssl
import subprocess
import sys
import urllib.request
import xml.etree.ElementTree as ET
import zipfile

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "artifacts/catalogue-deps"))
from janome.tokenizer import Tokenizer
from pykakasi import kakasi
from pypinyin import lazy_pinyin, Style
from pypinyin.contrib.tone_convert import to_tone
from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter
from opencc import OpenCC

CACHE = ROOT / "artifacts/catalogue-cache"
OUTPUT = ROOT / "content/catalogue"
SOURCES = {
    "jmdict.gz": ("https://www.edrdg.org/pub/Nihongo/JMdict_e.gz", "EDRDG JMdict contributors", "CC BY-SA 4.0", "https://www.edrdg.org/edrdg/licence.html"),
    "cedict.gz": ("https://www.mdbg.net/chinese/export/cedict/cedict_1_0_ts_utf-8_mdbg.txt.gz", "CC-CEDICT contributors / MDBG", "CC BY-SA 4.0", "https://cc-cedict.org/editor/editor.php?handler=Download"),
    "frequency-ja.txt": ("https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2018/ja/ja_full.txt", "FrequencyWords / OpenSubtitles 2018", "CC BY-SA 4.0", "https://github.com/hermitdave/FrequencyWords"),
    "frequency-zh.txt": ("https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2018/zh_cn/zh_cn_full.txt", "FrequencyWords / OpenSubtitles 2018", "CC BY-SA 4.0", "https://github.com/hermitdave/FrequencyWords"),
    "sentences-ja.zip": ("https://www.manythings.org/anki/jpn-eng.zip", "Tatoeba sentence owners / ManyThings selection", "CC BY 2.0 FR", "https://www.manythings.org/anki/"),
    "sentences-zh.zip": ("https://www.manythings.org/anki/cmn-eng.zip", "Tatoeba sentence owners / ManyThings selection", "CC BY 2.0 FR", "https://www.manythings.org/anki/"),
}
TOKENIZER = Tokenizer()
ROMANIZER = kakasi()
SIMPLIFIED = OpenCC("t2s")


def source(name, download=False):
    path = CACHE / name
    if not path.exists():
        if not download:
            raise RuntimeError(f"Missing {path}; run with --download to obtain sources.")
        CACHE.mkdir(parents=True, exist_ok=True)
        context = ssl.create_default_context()
        if hasattr(ssl, "VERIFY_X509_STRICT"):
            context.verify_flags &= ~ssl.VERIFY_X509_STRICT
        request = urllib.request.Request(SOURCES[name][0], headers={"User-Agent": "HibikiContentCatalogue/1.0"})
        with urllib.request.urlopen(request, context=context, timeout=60) as response:
            data = response.read(100 * 1024 * 1024 + 1)
        if not 50 < len(data) < 100 * 1024 * 1024:
            raise ValueError(f"Unexpected source size: {name}")
        path.write_bytes(data)
    return path.read_bytes()


def romaji(kana):
    return " ".join(item["hepburn"] for item in ROMANIZER.convert(kana))


def sentence_reading(text, language):
    if language == "zh":
        return " ".join(lazy_pinyin(text, style=Style.TONE, neutral_tone_with_five=False))
    # Janome splits 8月 into an unread numeral and 月/ツキ. Keep calendar
    # readings atomic; even hiragana month names can be split as particles.
    matches = list(re.finditer(r"(?<!\d)(1[0-2]|[1-9])月(?!間)", text))
    if matches:
        months = json.loads((ROOT / "src/japanese-months.json").read_text(encoding="utf-8"))["months"]
        parts, position = [], 0
        for match in matches:
            parts.extend((sentence_reading(text[position:match.start()], language), months[int(match[1]) - 1][1]))
            position = match.end()
        parts.append(sentence_reading(text[position:], language))
        return " ".join(part for part in parts if part)
    result = []
    geminate = False
    for token in TOKENIZER.tokenize(text):
        reading = token.reading if token.reading != "*" else token.surface
        if token.part_of_speech.startswith("助詞"):
            reading = {"は": "ワ", "へ": "エ", "を": "オ"}.get(token.surface, reading)
        ends_with_stop = reading.endswith(("ッ", "っ"))
        if ends_with_stop:
            reading = reading[:-1]
        latin = romaji(reading)
        if geminate and latin and latin[0] not in "aeioun":
            latin = latin[0] + latin
            if result:
                result[-1] += latin
            else:
                result.append(latin)
        elif latin:
            result.append(latin)
        geminate = ends_with_stop
    return " ".join(result)


def ja_group(tags):
    label = " / ".join(tags).lower()
    if re.search(r"ichidan verb|godan verb|kuru verb|suru verb|irregular verb", label):
        return "verb"
    if "adjectiv" in label:
        return "adjective"
    if "adverb" in label:
        return "adverb"
    if "noun or participle which takes" in label:
        return "verbal noun"
    if "expressions" in label or "interjection" in label:
        return "expression"
    if any(tag.lower().startswith(("particle", "conjunction", "pronoun", "auxiliary", "numeric", "counter")) for tag in tags):
        return "function word"
    return "noun / other"


def japanese_dictionary(data):
    output = collections.defaultdict(list)
    for _, entry in ET.iterparse(io.BytesIO(gzip.decompress(data)), events=["end"]):
        if entry.tag != "entry":
            continue
        readings, writings = entry.findall("r_ele"), entry.findall("k_ele")
        for form in writings or readings:
            text = form.findtext("keb") or form.findtext("reb")
            if not re.fullmatch(r"[\u3040-\u30ff\u3400-\u9fffー]+", text or ""):
                continue
            eligible = [r for r in readings if not r.findall("re_restr") or text in [item.text for item in r.findall("re_restr")]]
            if not writings:
                eligible = [r for r in eligible if r.findtext("reb") == text]
            if not eligible:
                continue
            for reading in eligible:
                kana = reading.findtext("reb")
                senses = [s for s in entry.findall("sense") if (not s.findall("stagk") or text in [x.text for x in s.findall("stagk")]) and (not s.findall("stagr") or kana in [x.text for x in s.findall("stagr")])]
                if not senses:
                    continue
                sense = senses[0]
                if sense.findall("misc") and any(re.search(r"archaic|obsolete|rare|obscure|vulgar|derogatory", x.text or "") for x in sense.findall("misc")):
                    continue
                tags = [x.text for x in sense.findall("pos")]
                group = ja_group(tags)
                common = bool(form.findall("ke_pri") or form.findall("re_pri") or reading.findall("re_pri"))
                if not common and group != "function word":
                    continue
                glosses = [g.text for g in sense.findall("gloss") if g.text and g.get("{http://www.w3.org/XML/1998/namespace}lang", "eng") == "eng"]
                if not glosses:
                    continue
                output[text].append({"text": text, "kana": kana, "meaning": " / ".join(glosses[:3]), "dictionary_id": entry.findtext("ent_seq"), "dictionary_tags": "; ".join(tags), "teaching_group": group})
        entry.clear()
    return output


ZH_DESCRIPTIVE = set("好 大 小 多 少 高 低 长 短 宽 窄 快 慢 新 旧 老 年轻 热 冷 暖 凉 干净 脏 漂亮 美丽 帅 可爱 丑 贵 便宜 容易 简单 困难 复杂 重要 必要 方便 麻烦 安全 危险 安静 热闹 忙 空闲 累 饿 渴 饱 健康 舒服 难受 痛 开心 高兴 快乐 难过 伤心 生气 紧张 害怕 担心 满意 失望 有趣 无聊 奇怪 普通 特别 正常 新鲜 好吃 好喝 甜 酸 苦 辣 咸 软 硬 重 轻 深 浅 远 近 早 晚 满 空 对 错 正确 错误 相同 不同 一样 清楚 明白 聪明 笨 认真 仔细 严重 顺利 成功 失败 自由 忙碌 热情 冷静 诚实 礼貌 客气 友好 丰富 合适 合理 充分 完整 全面 真实 假 真 坏 优秀 伟大 强 弱 亮 黑 白 红 绿 蓝 黄 湿 干 急 慢慢 舒适 流行 有名 著名 现代 古老 便捷 遥远 亲切 温柔 温暖 耐心 自信".split())
ZH_MODIFIERS = set("很 太 非常 真 真正 十分 特别 比较 更 最 挺 极其 相当 有点 一点 稍微 几乎 差不多 大概 也 都 还 又 再 已经 正在 正 就 才 刚 刚刚 一直 总是 常常 经常 往往 有时 偶尔 从来 从不 永远 马上 立刻 立即 赶快 慢慢 一起 互相 只 只是 仅仅 光 甚至 连 完全 全部 一共 总共 大约 左右 可能 也许 或许 一定 肯定 当然 果然 其实 原来 本来 终于 毕竟 究竟 到底 简直 难道 难怪 并且 不 没 没有 别 不要 必须 得 应该 应当 不必 不用 需要 先 然后 后来 接着 最后 首先 其次 另外 此外 同时 仍然 依然 重新 再次 逐渐 渐渐 不断 连续 直接 亲自 特意 故意 顺便 随便 随时 尽量 认真 仔细 清楚 清清楚楚 越来越 通常 一般 平常 特别地 肯 各自 分别 立马 仍 确实 实在 究竟 正好 恰好 反而 反正 因此 所以 于是 不然 否则 反复 提前 暂时 总 不但 不仅 尤其 主要 基本 大多 多么 怎么 怎样 这么 那么 最好".split())
ZH_FUNCTION = set("我 你 您 他 她 它 我们 你们 他们 她们 自己 大家 别人 谁 什么 哪 哪个 哪里 哪儿 这 这个 这里 这儿 那 那个 那里 那儿 每 各 某 所有 一些 其他 其它 另 一个 两 个 本 张 件 条 只 辆 次 遍 位 杯 碗 份 片 双 对 些 点 块 元 角 分 天 年 月 日 号 和 跟 与 同 或 或者 还是 而 但是 可是 不过 因为 所以 如果 要是 就算 即使 虽然 尽管 只要 只有 无论 不管 直到 趁 除了 为了 关于 对于 按照 根据 通过 由于 作为 从 到 在 向 往 离 把 被 给 对 为 比 以 由 的 地 得 了 着 过 吗 呢 吧 啊 呀 哦 嗯 嘛 啦 是 有 能 会 可以 应该 要 想 愿意 敢 必须 不得不 之 内 外 上 下 中 里 前 后 之间 以上 以下 以前 以后 时候 的话 的确".split())


def chinese_dictionary(data):
    output = collections.defaultdict(list)
    for line in gzip.decompress(data).decode("utf-8").splitlines():
        match = re.fullmatch(r"(\S+) (\S+) \[([^]]+)\] /(.+)/", line)
        if not match:
            continue
        traditional, text, numeric, gloss = match.groups()
        if numeric[:1].isupper() or not re.fullmatch(r"[\u3400-\u9fff]+", text):
            continue
        senses = [part for part in gloss.split("/") if part and not re.search(r"^(surname|variant of|old variant|see |CL:)|Taiwan pr\.|archaic|vulgar|derogatory", part, re.I)]
        if not senses:
            continue
        meaning = " / ".join(senses[:3])
        if text in ZH_FUNCTION:
            group = "function word"
        elif text in ZH_DESCRIPTIVE:
            group = "descriptive word"
        elif text in ZH_MODIFIERS or re.search(r"\(adverb\)", meaning):
            group = "adverb / modifier"
        elif any(re.match(r"(?:\([^)]*\)\s*)?to\s", part) for part in senses[:2]):
            group = "verb candidate"
        elif re.search(r"\(interj\.?\)|\(exclamation\)", meaning):
            group = "expression"
        else:
            group = "other / needs categorisation"
        output[text].append({"text": text, "traditional": traditional, "reading_numeric": numeric.lower(), "reading": " ".join(to_tone(s.lower().replace("u:", "v")) for s in numeric.split()), "meaning": meaning, "dictionary_id": f"{traditional} {text} [{numeric}]", "dictionary_tags": "", "teaching_group": group})
    return output


def frequency_candidates(language, dictionary, data):
    candidates = {}
    lines = data.decode("utf-8").splitlines()
    limit = 30000 if language == "ja" else 50000
    for rank, line in enumerate(lines[:limit], 1):
        surface, count = line.rsplit(" ", 1)
        if not re.fullmatch(r"[\u3040-\u30ff\u3400-\u9fffー]+", surface) or len(surface) > 16:
            continue
        possibilities = [(surface, None)]
        if language == "ja":
            tokens = list(TOKENIZER.tokenize(surface))
            if len(tokens) == 1 and not any(tag in tokens[0].part_of_speech for tag in ("固有名詞", "接尾", "記号")):
                token = tokens[0]
                if token.base_form != "*":
                    possibilities.insert(0, (token.base_form, token.reading))
        for text, observed in possibilities:
            if text in candidates or text not in dictionary:
                continue
            entries = dictionary[text]
            if language == "ja":
                entry = min(entries, key=lambda e: romaji(e["kana"]) != romaji(observed) if observed else False)
            else:
                default_reading = {"的": "de5", "地": "de5", "得": "de5", "了": "le5", "着": "zhe5", "过": "guo5"}.get(text) or " ".join(lazy_pinyin(text, style=Style.TONE3, neutral_tone_with_five=True))
                entry = min(entries, key=lambda e: e["reading_numeric"].lower().replace("u:", "v") != default_reading)
            candidates[text] = {**entry, "frequency_rank": rank, "frequency_count": int(count), "observed_token": surface}
    return list(candidates.values())


def choose_vocabulary(language, candidates, existing):
    queues = collections.defaultdict(list)
    lexical_entries = set()
    for row in sorted(candidates, key=lambda row: (row["frequency_rank"], row["text"])):
        if language == "ja" and row["dictionary_id"] in lexical_entries:
            continue
        lexical_entries.add(row["dictionary_id"])
        queues[row["teaching_group"]].append(row)
    quotas = {"verb": 650, "adjective": 300, "adverb": 250, "function word": 150, "expression": 100, "verbal noun": 100, "noun / other": 450} if language == "ja" else {"verb candidate": 850, "descriptive word": 180, "adverb / modifier": 170, "function word": 180, "expression": 70, "other / needs categorisation": 550}
    picked = []
    for group, quota in quotas.items():
        picked.extend(queues[group][:quota])
    seen = {row["text"] for row in picked}
    while len(picked) < 2000:
        added = False
        for group in quotas:
            unused = next((row for row in queues[group] if row["text"] not in seen), None)
            if unused is None:
                continue
            if group in ("noun / other", "verbal noun", "other / needs categorisation") and sum(row["teaching_group"] in ("noun / other", "verbal noun", "other / needs categorisation") for row in picked) >= 650:
                continue
            picked.append(unused)
            seen.add(unused["text"])
            added = True
            if len(picked) == 2000:
                break
        if not added:
            raise ValueError(f"Only {len(picked)} balanced vocabulary candidates available for {language}")
    # Arrange 100 review batches with a rotating mix of word types.
    queues = {group: collections.deque(sorted((r for r in picked if r["teaching_group"] == group), key=lambda r: r["frequency_rank"])) for group in quotas}
    rows = []
    while any(queues.values()):
        for group in quotas:
            if not queues[group]:
                continue
            row = queues[group].popleft()
            if language == "ja":
                row["reading"] = romaji(row["kana"])
            current = existing.get((language, row["text"]))
            row.update({"id": f"{language}-catalogue-word-{hashlib.sha256(row['text'].encode()).hexdigest()[:12]}", "language": language, "batch": (len(rows) // 20) + 1, "in_current_app": bool(current), "current_app_id": current["id"] if current else "", "editorial_status": "needs context and reading review", "audio_status": "existing context available" if current else "not prepared", "source": SOURCES["jmdict.gz" if language == "ja" else "cedict.gz"][3], "license": "CC BY-SA 4.0", "frequency_source": SOURCES[f"frequency-{language}.txt"][0], "frequency_license": "CC BY-SA 4.0"})
            row["reading_status"] = "source kana; generated romaji; verify chosen sense" if language == "ja" else "source dictionary pinyin; verify chosen sense and contextual tones"
            rows.append(row)
    assert len(rows) == 2000
    return rows


TOPICS = {
    "greetings and introductions": r"\b(hello|goodbye|name|meet you|morning|welcome)\b",
    "understanding and clarification": r"\b(understand|mean|repeat|explain|pronounce|say that|speak slowly)\b",
    "food and drink": r"\b(eat|food|drink|water|coffee|tea|rice|bread|lunch|dinner|breakfast|hungry|thirsty|cook|meal|restaurant)\b",
    "shopping and payment": r"\b(buy|bought|sell|shop|store|price|cost|pay|money|cash|card|expensive|cheap|size)\b",
    "travel and transport": r"\b(train|bus|taxi|ticket|airport|flight|station|travel|trip|bicycle|car|drive)\b",
    "directions and places": r"\b(where|left|right|straight|near|far|street|road|map|turn|direction|address|bank)\b",
    "home and chores": r"\b(home|house|room|kitchen|clean|wash|laundry|door|window|apartment|rent|bed)\b",
    "work and appointments": r"\b(work|job|office|meeting|appointment|boss|colleague|business|deadline|company)\b",
    "study and language": r"\b(study|learn|school|student|teacher|lesson|class|homework|exam|test|language|read|book|write)\b",
    "family and relationships": r"\b(family|mother|father|parent|sister|brother|child|children|friend|husband|wife|married)\b",
    "time and routines": r"\b(time|today|tomorrow|yesterday|morning|evening|night|week|month|year|early|late|hour|minute|daily)\b",
    "weather and seasons": r"\b(weather|rain|snow|sunny|cloudy|wind|hot|cold|warm|season|summer|winter|spring|autumn)\b",
    "health and feelings": r"\b(doctor|hospital|medicine|sick|ill|hurt|pain|tired|sleep|rest|healthy|feel|happy|sad|angry|worried|afraid)\b",
    "hobbies and entertainment": r"\b(play|game|music|song|sing|dance|movie|film|sport|swim|walk|run|hobby|guitar|piano|draw)\b",
    "technology and communication": r"\b(phone|call|email|message|computer|internet|battery|screen|password|website|download|photo|camera)\b",
    "plans and invitations": r"\b(plan|invite|join|let's|shall we|would you like|going to|hope|promise|intend)\b",
    "help and requests": r"\b(help|please|could you|would you|can you|need|lend|borrow|show me|tell me)\b",
    "opinions and decisions": r"\b(think|believe|agree|disagree|opinion|choose|decide|prefer|suggest|recommend|idea|reason)\b",
    "nature and animals": r"\b(dog|cat|bird|animal|tree|flower|river|mountain|sea|beach|forest|garden)\b",
    "descriptions and comparisons": r"\b(big|small|large|long|short|fast|slow|easy|difficult|different|same|better|best|beautiful|interesting|than)\b",
}


def topic_for(english):
    return next((name for name, pattern in TOPICS.items() if re.search(pattern, english, re.I)), "everyday conversation")


def choose_sentences(language, data, current_clips):
    archive = zipfile.ZipFile(io.BytesIO(data))
    name = "jpn.txt" if language == "ja" else "cmn.txt"
    buckets = collections.defaultdict(list)
    seen = set()
    for line in archive.read(name).decode("utf-8-sig").splitlines():
        parts = line.split("\t")
        if len(parts) != 3:
            continue
        english, original_text, attribution = parts
        text = SIMPLIFIED.convert(original_text) if language == "zh" else original_text
        count = len(re.findall(r"[A-Za-z]+(?:['’][A-Za-z]+)?", english))
        if not 3 <= count <= 16 or not 5 <= len(text) <= 65 or text in seen:
            continue
        if re.search(r"\b(Tom|Mary|John|Boston|Toki Pona|kill|murder|suicide|rape|drunk|cocaine|nigger)\b", english, re.I):
            continue
        ids = re.findall(r"#(\d+) \(([^)]*)\)", attribution)
        if len(ids) != 2:
            continue
        seen.add(text)
        band = "short" if count <= 6 else "medium" if count <= 10 else "longer"
        buckets[(band, topic_for(english))].append((english, text, attribution, ids, original_text))
    picked = []
    for band, quota in [("short", 350), ("medium", 450), ("longer", 200)]:
        queues = {topic: collections.deque(buckets[(band, topic)]) for topic in [*TOPICS, "everyday conversation"]}
        count = 0
        while count < quota and any(queues.values()):
            for topic, queue in queues.items():
                if not queue:
                    continue
                english, text, attribution, ids, original_text = queue.popleft()
                sentence_id, author = ids[1]
                current = current_clips.get((language, text))
                picked.append({"id": f"{language}-catalogue-sentence-{sentence_id}", "language": language, "topic": topic, "length_band": band, "text": text, "reading": sentence_reading(text, language), "meaning": english, "source": f"https://tatoeba.org/en/sentences/show/{sentence_id}", "source_sentence_id": sentence_id, "source_author": author, "english_sentence_id": ids[0][0], "english_author": ids[0][1], "attribution": attribution, "license": "CC BY 2.0 FR", "selection_source": "https://www.manythings.org/anki/", "reading_status": "automatically generated; verify in context", "editorial_status": "needs contextual review", "audio_status": "bundled native recording" if current else "not checked or prepared", "current_clip_id": current["id"] if current else ""})
                picked[-1]["original_source_text"] = original_text
                picked[-1]["script_adaptation"] = "converted to Simplified Chinese; verify conversion" if original_text != text else "none"
                count += 1
                if count == quota:
                    break
        if count < quota:
            raise ValueError(f"Not enough {band} sentences for {language}")
    assert len(picked) == 1000
    return picked


def table_fields(rows):
    fields = list(dict.fromkeys(key for row in rows for key in row))
    first = ("batch", "topic", "target", "text", "reading", "meaning", "reply", "reply_reading", "reply_meaning", "teaching_group", "length_band", "instruction", "goal")
    return [key for key in first if key in fields] + [key for key in fields if key not in first]


def write_csv(name, rows):
    fields = table_fields(rows)
    with (OUTPUT / name).open("w", encoding="utf-8-sig", newline="") as file:
        writer = csv.DictWriter(file, fieldnames=fields)
        writer.writeheader()
        writer.writerows(rows)
    return fields


def create_workbook(tables, manifest):
    workbook = Workbook()
    intro = workbook.active
    intro.title = "Start here"
    notes = [
        ("Hibiki content catalogue", "Japanese and Mandarin content for editorial planning"),
        ("Entries", str(manifest["total_records"])),
        ("Vocabulary", "2,000 candidates per language; filter by teaching group and current app status"),
        ("Sentences", "1,000 translated sentence candidates per language; short, medium, and longer"),
        ("Dialogues", "60 original two-turn conversation drafts per language"),
        ("Prosody", "20 specific pitch/rhythm or tone targets per language"),
        ("App status", "Catalogue only. These files are outside public/ and are not bundled in the APK."),
        ("Review", "New content needs context, reading, and native-speaker review before publication."),
        ("Audio", "Audio readiness is explicit. No new recordings were downloaded or invented."),
        ("Japanese readings", "Vocabulary kana comes from JMdict. Romaji and sentence readings are generated aids."),
        ("Mandarin readings", "Vocabulary pinyin comes from CC-CEDICT; sentence pinyin is generated. Verify polyphones and sandhi."),
        ("Teaching groups", "Japanese labels derive from JMdict. Chinese groups are curated/heuristic candidates, not dictionary POS tags."),
        ("Difficulty", "Sentence length bands are navigation aids, not JLPT/HSK levels."),
        ("Frequency", "OpenSubtitles token ranks; Japanese observed inflections may map to base forms. Not universal word ranks."),
        ("Text licences", "Vocabulary/frequency: CC BY-SA 4.0; corpus sentences: CC BY 2.0 FR with per-row attribution."),
        ("Original drafts", "Project-authored drafts. No publication licence is assigned by this workbook."),
        ("Dictionary attribution", "Japanese definitions/readings: James William Breen and the Electronic Dictionary Research and Development Group (JMdict). Mandarin definitions/readings: CC-CEDICT contributors / MDBG. Derived vocabulary data retain CC BY-SA 4.0."),
        ("Corpus attribution", "Tatoeba sentence owners and Charles Kelly / ManyThings. Each sentence retains both author names and source IDs under CC BY 2.0 FR."),
        ("Chinese characters", "Sentence display uses Simplified Chinese. Original spellings and conversion flags are retained."),
    ]
    for note in notes:
        intro.append(note)
    intro.column_dimensions["A"].width = 24
    intro.column_dimensions["B"].width = 110
    for row in intro:
        for cell in row:
            cell.alignment = Alignment(vertical="top", wrap_text=True)
        intro.row_dimensions[row[0].row].height = 34
    for name, rows in {**tables, "Sources": manifest["sources"]}.items():
        sheet = workbook.create_sheet(name)
        fields = table_fields(rows)
        sheet.append(fields)
        for row_index, row in enumerate(rows, 2):
            # Force strings to stay text, including values beginning with '='.
            for column, key in enumerate(fields, 1):
                cell = sheet.cell(row=row_index, column=column, value=row.get(key, ""))
                if isinstance(cell.value, str):
                    cell.data_type = "s"
                cell.alignment = Alignment(vertical="top", wrap_text=True)
            sheet.row_dimensions[row_index].height = 44 if "vocabulary" in name else 60
        sheet.freeze_panes = "C2"
        sheet.auto_filter.ref = sheet.dimensions
        sheet.row_dimensions[1].height = 28
        for cell in sheet[1]:
            cell.fill = PatternFill("solid", fgColor="193E33")
            cell.font = Font(color="FFFFFF", bold=True)
            cell.alignment = Alignment(wrap_text=True)
        for index, key in enumerate(fields, 1):
            width = 42 if any(x in key for x in ("meaning", "notes", "goal", "instruction", "attribution")) else 26
            if key in ("text", "reply", "reading", "reply_reading"):
                width = 40
            elif key == "batch":
                width = 10
            sheet.column_dimensions[get_column_letter(index)].width = width
    workbook.save(OUTPUT / "hibiki-content-catalogue.xlsx")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--download", action="store_true")
    args = parser.parse_args()
    OUTPUT.mkdir(parents=True, exist_ok=True)
    source_data = {name: source(name, args.download) for name in SOURCES}
    print("Sources loaded.", flush=True)
    script = "import {words} from './src/curriculum.ts'; console.log(JSON.stringify(words));"
    existing_words = json.loads(subprocess.check_output(["node", "--experimental-strip-types", "--input-type=module", "-e", script], cwd=ROOT))
    existing = {(word["language"], word["text"]): word for word in existing_words}
    clips = json.loads((ROOT / "src/samples.json").read_text(encoding="utf-8")) + json.loads((ROOT / "src/frequency-pack.json").read_text(encoding="utf-8"))["clips"]
    current_clips = {(clip["language"], clip["text"]): clip for clip in clips}
    dictionaries = {"ja": japanese_dictionary(source_data["jmdict.gz"]), "zh": chinese_dictionary(source_data["cedict.gz"])}
    print("Dictionaries loaded.", flush=True)
    tables = {}
    for language, label in [("ja", "Japanese"), ("zh", "Mandarin")]:
        candidates = frequency_candidates(language, dictionaries[language], source_data[f"frequency-{language}.txt"])
        print(f"{label}: {len(candidates)} lexical candidates.", flush=True)
        words = choose_vocabulary(language, candidates, existing)
        sentences = choose_sentences(language, source_data[f"sentences-{language}.zip"], current_clips)
        write_csv(f"{language}-vocabulary.csv", words)
        write_csv(f"{language}-sentences.csv", sentences)
        tables[f"{label} vocabulary"] = words
        tables[f"{label} sentences"] = sentences
        print(f"{label}: {len(words)} words, {len(sentences)} sentences prepared.", flush=True)
    drafts = json.loads((ROOT / "content/catalogue-drafts.json").read_text(encoding="utf-8"))
    for language, label in [("ja", "Japanese"), ("zh", "Mandarin")]:
        dialogues = []
        for scene in drafts["dialogues"]:
            first, reply = scene[language]
            translations = scene.get(f"english_{language}", scene["english"])
            dialogues.append({"id": f"{language}-dialogue-{scene['id']}", "language": language, "topic": scene["topic"], "goal": scene["goal"], "text": first, "reading": sentence_reading(first, language), "meaning": translations[0], "reply": reply, "reply_reading": sentence_reading(reply, language), "reply_meaning": translations[1], "register": "polite everyday conversation", "editorial_status": "original draft; needs native review", "audio_status": "not recorded", "license": "project-authored draft; not released"})
        drills = [{"id": f"{language}-prosody-{i+1:02d}", "language": language, **row, "editorial_status": "draft; verify with a native speaker", "audio_status": "not recorded", "license": "project-authored draft; not released"} for i, row in enumerate(drafts["prosody"][language])]
        write_csv(f"{language}-dialogues.csv", dialogues)
        write_csv(f"{language}-prosody.csv", drills)
        tables[f"{label} dialogues"] = dialogues
        tables[f"{label} prosody"] = drills
    manifest = {
        "version": 1, "created": "2026-11-24", "purpose": "editorial content catalogue; not app-ready lessons",
        "total_records": sum(len(rows) for rows in tables.values()),
        "counts": {name: len(rows) for name, rows in tables.items()},
        "teaching_group_counts": {name: dict(collections.Counter(row["teaching_group"] for row in rows)) for name, rows in tables.items() if name.endswith("vocabulary")},
        "existing_vocabulary_matches": {name: sum(row["in_current_app"] for row in rows) for name, rows in tables.items() if name.endswith("vocabulary")},
        "sentence_topic_counts": {name: dict(collections.Counter(row["topic"] for row in rows)) for name, rows in tables.items() if name.endswith("sentences")},
        "sources": [{"file": name, "url": item[0], "attribution": item[1], "license": item[2], "license_reference": item[3], "sha256": hashlib.sha256(source_data[name]).hexdigest(), "bytes": len(source_data[name])} for name, item in SOURCES.items()],
        "preparation": {"script": "scripts/create-content-catalogue.py", "requirements": "scripts/catalogue-requirements.txt", "outputs": "CSV files use UTF-8 with BOM for spreadsheet compatibility", "new_audio_bytes": 0, "app_bundle_bytes_added": 0},
    }
    (OUTPUT / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    create_workbook(tables, manifest)
    print(json.dumps({"total_records": manifest["total_records"], "counts": manifest["counts"], "groups": manifest["teaching_group_counts"]}, ensure_ascii=False, indent=2), flush=True)


if __name__ == "__main__":
    main()
