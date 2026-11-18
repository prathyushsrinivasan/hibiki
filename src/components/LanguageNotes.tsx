import type { Clip } from "../storage";
const notes: Record<
  string,
  { text: string; units: { text: string; reading: string; note: string }[] }
> = {
  "ja-hello": {
    text: "Five morae: こ・ん・に・ち・は. Give ん its own beat. Follow this speaker’s pitch movement; greeting intonation varies by context.",
    units: [
      { text: "こん", reading: "kon", note: "Two beats, including ん." },
      {
        text: "にちは",
        reading: "nichiwa",
        note: "Keep the ending light and listen to its movement.",
      },
    ],
  },
  "ja-thanks": {
    text: "Five morae: あ・り・が・と・う is five written kana but the long とう occupies two morae, giving five beats in total. Listen to the accent drop and keep the long ending.",
    units: [
      { text: "あり", reading: "ari", note: "Listen to the start." },
      {
        text: "がとう",
        reading: "gatō",
        note: "The long ō occupies two beats.",
      },
    ],
  },
  "zh-hello": {
    text: "Dictionary tones: nǐ hǎo (3 + 3). Before another third tone, the first normally changes to a rising tone: ní hǎo (2 + 3). The written pinyin usually retains nǐ.",
    units: [
      {
        text: "你",
        reading: "nǐ → ní ↗",
        note: "Third-tone sandhi: listen for the rising first syllable.",
      },
      {
        text: "好",
        reading: "hǎo ∨",
        note: "Listen for the final low or dipping tone.",
      },
    ],
  },
  "zh-rain": {
    text: "Xià yǔ: fourth tone followed by third tone. Listen for the fall on xià and the low/dipping movement on yǔ.",
    units: [
      { text: "下", reading: "xià ↘", note: "Fourth tone: falling." },
      { text: "雨", reading: "yǔ ∨", note: "Third tone: low or dipping." },
    ],
  },
  "zh-thanks": {
    text: "Xièxie: fourth tone followed by a neutral syllable. Keep the second syllable light; its pitch depends on the preceding tone.",
    units: [
      { text: "谢", reading: "xiè ↘", note: "Fourth tone: falling." },
      { text: "谢", reading: "xie ·", note: "Neutral tone: short and light." },
    ],
  },
};
export default function LanguageNotes({
  clip,
  duration,
  onPlay,
}: {
  clip: Clip;
  duration: number;
  onPlay: (start: number, end: number, name: string) => void;
}) {
  const note = notes[clip.id];
  if (!note && !clip.annotation) return null;
  return (
    <details className="language-notes">
      <summary>
        {clip.language === "ja"
          ? "Pitch accent and rhythm"
          : "Tones in this phrase"}
      </summary>
      <p>{clip.annotation || note?.text}</p>
      {note && (
        <>
          <div className="syllable-list">
            {note.units.map((unit, i) => (
              <button
                className="syllable-button"
                key={i}
                onClick={() =>
                  onPlay(
                    (duration * i) / note.units.length,
                    (duration * (i + 1)) / note.units.length,
                    `syllable-${i}`,
                  )
                }
              >
                <strong lang={clip.language}>{unit.text}</strong>
                <span>{unit.reading}</span>
                <small>{unit.note}</small>
              </button>
            ))}
          </div>
          <small>
            Replay boundaries are approximate listening sections, not phoneme
            alignment.
          </small>
        </>
      )}
      {clip.language === "ja" ? (
        <p>
          A pitch accent marks where a word’s pitch drops. Unaccented patterns
          have no within-word drop; phrase intonation and dialect can change the
          contour.{" "}
          <a
            href="https://www.gavo.t.u-tokyo.ac.jp/ojad/eng/pages/home"
            target="_blank"
            rel="noreferrer"
          >
            Explore OJAD’s accent dictionary
          </a>
          .
        </p>
      ) : (
        <p>
          Relative pitch makes different vocal registers comparable. A tone
          contour alone cannot establish whether a syllable or word was correct.
        </p>
      )}
    </details>
  );
}
