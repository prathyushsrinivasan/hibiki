"""Fetch selected, individually licensed human sentence recordings from Tatoeba.

Audio and text have separate licenses. This pack includes noncommercial audio;
keep its attribution and license labels when redistributing the app.
"""
import json, pathlib, urllib.request, time

ROOT = pathlib.Path(__file__).resolve().parents[1]
SELECTION = {
    12210: ("Hontō ni arigatō.", "Thank you so much.", "Beginner"),
    1682: ("Nani shiteru no?", "What are you doing?", "Beginner"),
    1684: ("Shinpai shinaide.", "Don't worry.", "Beginner"),
    1685: ("Hontō?", "Really?", "Beginner"),
    1686: ("Isoide!", "Hurry!", "Beginner"),
    1688: ("Nanika onomi ni narimasu ka?", "Would you like something to drink?", "Intermediate"),
    1690: ("Hitoban tomete moraitain dakedo.", "I'd like to stay the night.", "Intermediate"),
    12197: ("Ryokō wa tanoshikatta desu ka?", "Did you enjoy your trip?", "Intermediate"),
    12196: ("Reizōko no naka no mono wa, nandemo gojiyū ni meshiagatte kudasai.", "Please help yourself to anything in the refrigerator.", "Advanced"),
}

def request(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "HibikiLanguagePractice/2.0 (offline educational practice)"}), timeout=20)

def main():
    samples = json.loads((ROOT / "src/samples.json").read_text(encoding="utf-8"))
    with request("https://api.tatoeba.org/unstable/audios?lang=jpn&limit=50") as response:
        data = json.load(response)
    evidence_file = ROOT / "source-audio/tatoeba-attribution.json"
    evidence = json.loads(evidence_file.read_text(encoding="utf-8")) if evidence_file.exists() else []
    for audio in data["data"]:
        if audio["id"] not in SELECTION:
            continue
        clip_id = "ja-sentence-" + str(audio["id"])
        if any(c["id"] == clip_id for c in samples):
            continue
        if audio["license"] != "CC BY-NC 4.0" or audio["sentence"]["is_unapproved"]:
            raise ValueError("This recording's license or sentence status changed; review it manually.")
        with request("https://api.tatoeba.org/v1/audios/" + str(audio["id"]) + "/file") as response:
            original = response.read(2 * 1024 * 1024)
        if len(original) < 100:
            raise ValueError("Audio download was empty.")
        (ROOT / "source-audio" / (clip_id + ".mp3")).write_bytes(original)
        reading, meaning, difficulty = SELECTION[audio["id"]]
        sentence = audio["sentence"]
        samples.append({"id": clip_id, "language": "ja", "text": sentence["text"], "reading": reading,
            "meaning": meaning, "category": "Conversation practice", "difficulty": difficulty,
            "tags": ["sentence", "conversation", "noncommercial-audio"], "url": "/audio/" + clip_id + ".mp3",
            "author": audio["author"], "source": "https://tatoeba.org/en/sentences/show/" + str(sentence["id"]),
            "license": audio["license"], "licenseUrl": "https://creativecommons.org/licenses/by-nc/4.0/",
            "textAuthor": sentence["owner"], "textLicense": sentence["license"], "textLicenseUrl": "https://creativecommons.org/licenses/by/2.0/fr/",
            "note": "Human sentence recording from Tatoeba; noncommercial audio; PCM conversion",
            "annotation": "Listen for the sentence's rhythm and phrase ending. Practice a short section first, then the complete sentence."})
        evidence.append(audio)
        (ROOT / "src/samples.json").write_text(json.dumps(samples, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print("Added", clip_id, difficulty, flush=True)
        time.sleep(0.5)
    (ROOT / "source-audio/tatoeba-attribution.json").write_text(json.dumps(evidence, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

if __name__ == "__main__":
    main()
