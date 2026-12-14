import type { Word } from "../curriculum";
import NativePitchContour from "./NativePitchContour";
import type { VoiceRange } from "../analysisClient";
import {
  accentDescription,
  accentLevels,
  japaneseAccents,
  mandarinTones,
  toneArrows,
  toneNames,
} from "../prosody";

export default function WordProsody({
  word,
  sentenceUrl,
  wordUrl,
  cursor = 0,
  range = "wide",
}: {
  word: Word;
  sentenceUrl?: string;
  wordUrl?: string;
  cursor?: number;
  range?: VoiceRange;
}) {
  if (word.language === "fr") {
    return (
      <div className="word-prosody">
        <span className="learning-kicker">French pronunciation</span>
        <p>{word.pronunciation}</p>
      </div>
    );
  }
  if (word.language === "ja") {
    const pattern = japaneseAccents[word.id];
    if (!pattern) {
      if (wordUrl)
        return (
          <NativePitchContour
            url={wordUrl}
            range={range}
            cursor={cursor}
            label="Native word"
          />
        );
      if (sentenceUrl)
        return <NativePitchContour url={sentenceUrl} range={range} />;
      return (
        <p className="learning-muted">
          A verified word accent diagram is not available for this entry.
        </p>
      );
    }
    const labels = [...pattern.morae, "が"];
    const levels = accentLevels(pattern.morae, pattern.drop, true);
    const x = (index: number) => 30 + index * 48;
    const y = (index: number) => (levels[index] === "H" ? 24 : 66);
    return (
      <div className="word-prosody japanese-prosody">
        <span className="learning-kicker">WORD PITCH ACCENT</span>
        <svg
          viewBox={`0 0 ${labels.length * 48 + 12} 110`}
          role="img"
          aria-label={`${word.text}: ${accentDescription(word)}. ${levels.join(" → ")}. Dashed final point is a following particle.`}
        >
          <path
            d={pattern.morae
              .map((_, i) => `${i ? "L" : "M"}${x(i)},${y(i)}`)
              .join(" ")}
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
          />
          <path
            d={`M${x(labels.length - 2)},${y(labels.length - 2)} L${x(labels.length - 1)},${y(labels.length - 1)}`}
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeDasharray="4 5"
            opacity=".5"
          />
          {labels.map((label, i) => (
            <g key={i} opacity={i === labels.length - 1 ? 0.55 : 1}>
              <circle
                cx={x(i)}
                cy={y(i)}
                r={i === labels.length - 1 ? 4 : 6}
                fill={i === labels.length - 1 ? "none" : "currentColor"}
                stroke="currentColor"
                strokeWidth="2"
              />
              <text x={x(i)} y="99" textAnchor="middle" fontSize="16">
                {label}
              </text>
            </g>
          ))}
          {pattern.drop > 0 && (
            <text
              x={(x(pattern.drop - 1) + x(pattern.drop)) / 2}
              y="17"
              textAnchor="middle"
              fontSize="17"
            >
              ↓
            </text>
          )}
        </svg>
        <strong>{accentDescription(word)}</strong>
        <details>
          <summary>About this pattern</summary>
          <p>
            One dot per mora. The faded が shows the pitch of a following
            particle; it is a guide, not part of the word recording.
          </p>
          <small>
            Standard Tokyo citation pattern. Sentence delivery and regional
            accents vary.{" "}
            <a href={pattern.source} target="_blank" rel="noreferrer">
              Pattern reference
            </a>
          </small>
        </details>
      </div>
    );
  }
  const pattern =
    mandarinTones[word.id] ??
    (word.tones && {
      syllables: word.reading.split(/\s+/),
      tones: word.tones,
      characters: [...word.text],
    });
  if (!pattern)
    return (
      <p className="learning-muted">
        Dictionary reading: {word.reading}. Listen for contextual tone changes
        in the sentence.
      </p>
    );
  const paths: Record<number, string> = {
    0: "M20,45 L60,45",
    1: "M15,18 L85,18",
    2: "M15,65 L85,18",
    3: "M15,35 Q48,110 85,30",
    4: "M15,18 L85,65",
  };
  return (
    <div className="word-prosody chinese-prosody">
      <span className="learning-kicker">WORD TONES</span>
      <div className="tone-syllables">
        {pattern.syllables.map((syllable, i) => (
          <div key={i}>
            <strong lang="zh">{pattern.characters[i]}</strong>
            <span>
              {syllable} <b>{toneArrows[pattern.tones[i]]}</b>
            </span>
            <svg
              viewBox="0 0 100 85"
              role="img"
              aria-label={`${syllable}: ${toneNames[pattern.tones[i]]}`}
            >
              <path
                d={paths[pattern.tones[i]]}
                fill="none"
                stroke="currentColor"
                strokeWidth="4"
                strokeLinecap="round"
              />
            </svg>
            <small>{toneNames[pattern.tones[i]]}</small>
          </div>
        ))}
      </div>
      {["zh-you", "zh-good"].includes(word.id) && (
        <div className="tone-context">
          <strong>In 你好</strong>
          <span>
            <b lang="zh">你</b> nǐ → <b>ní ↗</b>
            <span> + </span>
            <b lang="zh">好</b> hǎo <b>∨</b>
          </span>
          <p>
            The first of two third tones rises. The final third tone can dip; in
            connected speech it is often simply low.
          </p>
        </div>
      )}
      {word.id === "zh-want" && (
        <p>
          In 你想吃什么, 你 rises before third-tone 想. 想 is usually low before
          吃, rather than a full dip.
        </p>
      )}
    </div>
  );
}
