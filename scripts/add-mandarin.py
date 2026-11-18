"""Prepare an attributed Mandarin sentence pack; originals stay outside public/."""
import concurrent.futures
import json
import pathlib
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[1]
# Pinyin retains dictionary tones; each annotation describes contextual realization.
SELECTION = {
    988877: ("Nín chéngjiā le ma?", "Are you married?", "Beginner", "Le and ma are neutral syllables. Keep the question particle light rather than giving it a full lexical tone."),
    988880: ("Qǐng zuò yīxià.", "Please sit down for a moment.", "Beginner", "Yī becomes rising yí before fourth-tone xià: yíxià (2 + 4). Qǐng is usually low before fourth-tone zuò, without a full final rise."),
    988881: ("Nǐ xiǎng chī shénme?", "What would you like to eat?", "Intermediate", "Nǐ + xiǎng is a 3 + 3 sequence: the first normally rises as ní. Keep me neutral in shénme, and listen for the high level tone on chī."),
    988883: ("Dāngrán shì de.", "Of course.", "Beginner", "Dāng is high and level; rán rises; shì falls. De is neutral and shorter than the preceding full-tone syllables."),
    988886: ("Qǐng nín yuánliàng.", "Please forgive me.", "Intermediate", "Qǐng is a low third tone before rising nín. Link the two rising syllables nín and yuán, then finish with falling liàng."),
    988895: ("Ménpiào duōshao qián?", "How much are the tickets?", "Intermediate", "Mén rises and piào falls. In duōshao, shao is commonly neutral. Qián has a rising lexical tone even though this is a question."),
    992919: ("Wǒ xiǎng qù huábīngchǎng.", "I want to go to the skating rink.", "Intermediate", "Wǒ + xiǎng (3 + 3) normally starts wó xiǎng. Listen for the contrast between rising huá and level bīng, followed by the low or dipping final chǎng."),
    992925: ("Nǐ tángxiōng jiào shénme míngzi?", "What is your older male cousin's name?", "Advanced", "Keep me and zi neutral in shénme and míngzi. The longer phrase alternates rising táng, level xiōng, and falling jiào; avoid turning every question syllable into a rise."),
    992931: ("Ràng wǒ wèi nǐ zuò zhè jiàn shì!", "Let me do this for you!", "Advanced", "Wǒ and nǐ are usually low before fourth tones. Wèi, zuò, zhè, jiàn and shì all fall, but sentence emphasis changes their height and strength."),
    992955: ("Wǒ jīntiān bù xiǎng qǐchuáng.", "I don't want to get out of bed today.", "Advanced", "Bù keeps fourth tone before third-tone xiǎng. Xiǎng + qǐ is a 3 + 3 sequence and commonly begins rising xiáng; qǐ remains low before rising chuáng."),
}


def request(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers={
        "User-Agent": "HibikiLanguagePractice/2.0 (educational audio attribution)"
    }), timeout=30)


def main():
    with request("https://api.tatoeba.org/unstable/audios?lang=cmn&limit=100&after=980000") as response:
        available = {a["id"]: a for a in json.load(response)["data"]}
    samples = json.loads((ROOT / "src/samples.json").read_text(encoding="utf-8"))
    evidence_path = ROOT / "source-audio/tatoeba-attribution.json"
    evidence = json.loads(evidence_path.read_text(encoding="utf-8"))

    def prepare(audio_id):
        audio = available[audio_id]
        sentence = audio["sentence"]
        if audio["license"] != "CC BY-NC 4.0" or sentence["is_unapproved"]:
            raise ValueError("License or sentence status changed; review before use.")
        clip_id = "zh-sentence-" + str(audio_id)
        target = ROOT / "source-audio" / (clip_id + ".mp3")
        if not target.exists():
            with request("https://api.tatoeba.org/v1/audios/" + str(audio_id) + "/file") as response:
                content = response.read(2 * 1024 * 1024 + 1)
            if not 100 < len(content) <= 2 * 1024 * 1024:
                raise ValueError("Audio download has an invalid size.")
            target.write_bytes(content)
        reading, meaning, difficulty, annotation = SELECTION[audio_id]
        clip = {
            "id": clip_id, "language": "zh", "text": sentence["text"],
            "reading": reading, "meaning": meaning, "difficulty": difficulty,
            "category": "Conversation practice", "tags": ["sentence", "tone", "conversation", "noncommercial-audio"],
            "url": "/audio/" + clip_id + ".mp3", "annotation": annotation,
            "author": audio["author"], "source": "https://tatoeba.org/en/sentences/show/" + str(sentence["id"]),
            "license": audio["license"], "licenseUrl": "https://creativecommons.org/licenses/by-nc/4.0/",
            "textAuthor": sentence["owner"], "textLicense": sentence["license"],
            "textLicenseUrl": "https://creativecommons.org/licenses/by/2.0/fr/",
            "note": "Human sentence recording from Tatoeba; noncommercial audio; PCM conversion",
        }
        return clip, audio

    with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
        for clip, audio in pool.map(prepare, SELECTION):
            if not any(c["id"] == clip["id"] for c in samples):
                samples.append(clip)
            if not any(a["id"] == audio["id"] for a in evidence):
                evidence.append(audio)
            print("Prepared", clip["id"], flush=True)
    (ROOT / "src/samples.json").write_text(json.dumps(samples, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    evidence_path.write_text(json.dumps(evidence, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
