"""Apply explicit sense corrections found while integrating the optional packs.

This is a text/source review, not a claim of native-speaker listening review.
"""
import json
import pathlib

root = pathlib.Path(__file__).resolve().parents[1]
path = root / "content/level-packs/sentence-source-selections.json"
choices = json.loads(path.read_text(encoding="utf-8"))
choices["ja"].update({
    "家": ["kokoro", "inakakyoshi-by-katai-tayama-01121", "At night, I bought sweets and went to Ikuji's house."],
    "本": ["kokoro", "meian-by-soseki-natsume-04566", "Then that afternoon, Yoshio went out of his way to bring me the book I wanted."],
    "いつも": ["kokoro", "kokoro-by-soseki-natsume-00420", "Sensei looked happier than usual."],
    "聞く": ["kokoro", "inakakyoshi-by-katai-tayama-00860", "The students silently listened to the principal's words."],
    "人": ["kokoro", "inakakyoshi-by-katai-tayama-03604", "People came streaming in from near and far."],
    "時間": ["kokoro", "kokoro-by-soseki-natsume-02876", "I stole some extra time to devote to it."],
})
choices["zh"].update({
    "书": ["aishell", "SSB04070008", "I prepared another book."],
    "吃": ["aishell", "SSB07840368", "Go and eat now."],
    "来": ["aishell", "SSB03380035", "No wonder you came late."],
    "看": ["aishell", "SSB03160018", "The whole family is lying together watching a movie."],
    "好": ["aishell", "SSB03540428", "The weather is very nice today."],
    "现在": ["aishell", "SSB05880465", "We are here now."],
    "朋友": ["aishell", "SSB06070413", "She is just a friend."],
    "时间": ["aishell", "SSB03540505", "I don't have time to come over today."],
    "写": ["aishell", "SSB05340151", "And I wrote a new book."],
    "冷": ["aishell", "SSB16240387", "It may be cold outside."],
    "已经": ["aishell", "SSB09870291", "I already told you."],
    "还": ["aishell", "SSB03160408", "They are still outside."],
    "生活": ["aishell", "SSB07460030", "The cost of living has gone up."],
})
path.write_text(json.dumps(choices, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print("Corrected five Japanese sense/reading mismatches and fourteen cross-card sentence collisions.")
