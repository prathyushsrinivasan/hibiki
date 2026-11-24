"""Prepare human-only isolated word sources, retaining original provenance.

Commons recordings retain their individual CC terms. JapanesePod101 dictionary
recordings have separate source terms; no open license or commercial permission
is implied. These are used for the owner's personal project, not republished as
an openly licensed dataset. No generated speech or sentence cuts are substituted.
Run convert-word-audio.mjs afterwards to prepare offline PCM playback.
"""
import hashlib, html, json, pathlib, re, ssl, sys, time, urllib.parse, urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[1]
COMMONS = {
    "ja-hello": "Ja-konnichiwa.ogg", "ja-thanks": "Ja-arigato.oga", "ja-what": "Ja-nani-anglonative.oga",
    "zh-you": "Zh-nǐ.ogg", "zh-good": "Zh-hǎo.ogg", "zh-thanks": "Zh-xièxie.ogg", "zh-want": "Zh-xiǎng.ogg",
    "zh-eat": "Zh-chī.ogg", "zh-what": "Zh-shénme.ogg", "zh-please": "Zh-qǐng.ogg", "zh-sit": "Zh-zuò.ogg",
}
DICTIONARY = {
    "ja-really": ("本当", "ほんとう"), "ja-worry": ("心配", "しんぱい"), "ja-do": ("為る", "する"),
    "ja-drink": ("飲む", "のむ"), "ja-hurry": ("急ぐ", "いそぐ"),
}

def request(url):
    ctx = ssl.create_default_context()
    # Python 3.14 adds an AKI strictness rule that rejects some Windows-trusted
    # corporate certificates; keep chain/hostname verification enabled.
    ctx.verify_flags &= ~ssl.VERIFY_X509_STRICT
    return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "HibikiLanguagePractice/3.0 (personal language study)"}), context=ctx, timeout=30)

def main():
    metadata_only = "--metadata-only" in sys.argv
    params = {"action": "query", "format": "json", "titles": "|".join("File:" + name for name in COMMONS.values()), "prop": "imageinfo", "iiprop": "url|extmetadata"}
    with request("https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(params)) as response: evidence = json.load(response)
    pages = {page["title"]: page for page in evidence["query"]["pages"].values()}
    result = {}
    for word_id, filename in COMMONS.items():
        page = pages.get("File:" + filename)
        if not page or not page.get("imageinfo"): raise ValueError("Missing human recording: " + word_id)
        info = page["imageinfo"][0]; meta = info["extmetadata"]
        url = info["url"].split("?")[0]
        suffix = pathlib.PurePosixPath(urllib.parse.urlparse(url).path).suffix
        existing = {"ja-hello": "ja-hello.ogg", "ja-thanks": "ja-thanks.oga", "zh-thanks": "zh-thanks.ogg"}
        original = ROOT / "source-audio" / existing.get(word_id, "word-" + word_id + suffix)
        if not original.exists() and not metadata_only:
            with request("https://commons.wikimedia.org/wiki/Special:Redirect/file/" + urllib.parse.quote(filename)) as response: data = response.read(3000000)
            if not data.startswith((b"OggS", b"RIFF", b"ID3")): raise ValueError("Unexpected word audio: " + word_id)
            original.write_bytes(data)
        result[word_id] = {"url": "/audio/words/" + word_id + ".wav", "original": original.name, "downloadUrl": url, "kind": "human", "author": html.unescape(re.sub("<[^>]+>", "", meta.get("Artist", {}).get("value", "Wikimedia contributor"))), "source": info["descriptionurl"], "license": meta.get("LicenseShortName", {}).get("value", "Source terms"), "licenseUrl": meta.get("LicenseUrl", {}).get("value", info["descriptionurl"]), "sha256": hashlib.sha256(original.read_bytes()).hexdigest() if original.exists() else ""}
        result[word_id]["licenseUrl"] = result[word_id]["licenseUrl"].replace("http://creativecommons.org/", "https://creativecommons.org/")
        print("Prepared human word:", word_id, flush=True)
        if not metadata_only: time.sleep(1)
    for word_id, (kanji, kana) in DICTIONARY.items():
        url = "https://assets.languagepod101.com/dictionary/japanese/audiomp3.php?" + urllib.parse.urlencode({"kanji": kanji, "kana": kana})
        original = ROOT / "source-audio" / ("word-" + word_id + ".mp3")
        # A previous する request returned the provider's missing-audio message;
        # use the dictionary entry 為る to request the actual する recording.
        if not metadata_only and (word_id == "ja-do" or not original.exists()):
            with request(url) as response: data = response.read(2000000)
            if not 1000 < len(data) < 20000: raise ValueError("Review dictionary audio before use: " + word_id)
            original.write_bytes(data)
        result[word_id] = {"url": "/audio/words/" + word_id + ".wav", "original": original.name, "downloadUrl": url, "kind": "human", "author": "JapanesePod101 / Innovative Language", "source": url, "license": "Provider terms · personal project", "licenseUrl": "https://www.japanesepod101.com/terms-of-service/", "sha256": hashlib.sha256(original.read_bytes()).hexdigest() if original.exists() else ""}
        print("Prepared human word:", word_id, flush=True)
    (ROOT / "source-audio/word-attribution.json").write_text(json.dumps({"commonsEvidence": evidence, "words": result}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (ROOT / "src/word-audio.json").write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

if __name__ == "__main__": main()
