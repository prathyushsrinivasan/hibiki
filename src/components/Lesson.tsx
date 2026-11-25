import { ArrowLeft, ArrowRight, Eye, Headphones, Volume2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { expressionById, setById, wordById } from "../curriculum";
import { wordExampleById } from "../wordExamples";
import type { LearningState, LearningEvent } from "../learning";
import { ratingDelay } from "../learning";
import type { Attempt, Clip } from "../storage";
import type { VoiceRange } from "../analysisClient";
import wordAudio from "../word-audio.json";
import SentencePractice from "./SentencePractice";
import WordProsody from "./WordProsody";
import NativePitchContour from "./NativePitchContour";
import { usePreference } from "../preferences";

export type CardAudio = {
  url: string;
  author: string;
  source: string;
  license: string;
  licenseUrl: string;
  kind: string;
};
const isolated: Record<string, CardAudio> = wordAudio;
type Props = {
  state: LearningState;
  clips: Clip[];
  saving: boolean;
  busy: boolean;
  playing: string;
  cursor: number;
  range: VoiceRange;
  deviceId: string;
  speed: number;
  onListen: (clipId: string, done?: () => void) => void;
  onWordListen: (url: string, wordId: string) => void;
  onStop: () => void;
  onRate: (
    rating: NonNullable<LearningEvent["rating"]>,
    attempt: Attempt | null,
    expressionId: string,
  ) => void;
  onAttempt: (attempt: Attempt) => void;
  onMorePractice: (clip: Clip) => void;
  onExit: () => void;
  onBusyChange: (busy: boolean) => void;
  onAttemptListen: (blob: Blob, id: string) => void;
};
export default function Lesson(p: Props) {
  const session = p.state.active!;
  const set = setById.get(session.setId)!;
  return (
    <section className="lesson anki-session" aria-label="Word card session">
      <div className="lesson-toolbar">
        <button
          className="learning-link"
          disabled={p.saving || p.busy}
          onClick={p.onExit}
        >
          <ArrowLeft size={17} /> Save and exit
        </button>
        <span>
          {set.title} · Card {session.index + 1} of {session.steps.length}
        </span>
      </div>
      <progress
        className="lesson-progress"
        aria-label="Session progress"
        value={session.index}
        max={session.steps.length}
      />
      <WordCard key={`${session.id}-${session.index}`} {...p} />
    </section>
  );
}
function WordCard(p: Props) {
  const session = p.state.active!,
    step = session.steps[session.index];
  const word = wordById.get(step.targetId)!;
  const clip = p.clips.find((c) => c.id === wordExampleById.get(word.id));
  const example = [...expressionById.values()].find(
    (e) => e.clipId === clip?.id && e.wordIds.includes(word.id),
  );
  const audio = isolated[word.id];
  const [revealed, setRevealed] = useState(false),
    [attempt, setAttempt] = useState<Attempt | null>(null);
  const [practiceOpen, setPracticeOpen] = usePreference(
    "session-speaking",
    true,
    (v): v is boolean => typeof v === "boolean",
  );
  const [autoProsody, setAutoProsody] = usePreference(
    "session-prosody",
    true,
    (v): v is boolean => typeof v === "boolean",
  );
  const [showSentence, setShowSentence] = useState(false);
  const [prosodyOpen, setProsodyOpen] = useState(false);
  const [prosodyTarget, setProsodyTarget] = useState<"word" | "sentence">(
    audio ? "word" : "sentence",
  );
  const autoOpened = useRef(false);
  const cardPlaying =
    p.playing === `word:${word.id}` ||
    (clip && p.playing === `lesson:${clip.id}`);
  useEffect(() => {
    if (cardPlaying && autoProsody) {
      autoOpened.current = true;
      setProsodyOpen(true);
    } else if (!cardPlaying && autoOpened.current) {
      autoOpened.current = false;
      setProsodyOpen(false);
    }
  }, [cardPlaying, autoProsody, prosodyTarget]);
  const [recordingBusy, setRecordingBusy] = useState(false),
    [showReading, setShowReading] = useState(
      p.state.onboarding?.level === "starting",
    );
  const titleRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    titleRef.current?.focus();
    return p.onStop;
  }, [p.onStop]);
  return (
    <article className="lesson-card word-study-card">
      <div className="card-word-front">
        <h2 tabIndex={-1} ref={titleRef} lang={word.language}>
          {word.text}
        </h2>
        <span>{word.reading}</span>
        {word.partOfSpeech && (
          <small className="word-part">{word.partOfSpeech}</small>
        )}
      </div>
      {audio && (
        <div className="card-isolated">
          <div className="card-step-title">
            <span>01</span>
            <h3>Listen to the word.</h3>
          </div>
          <button
            className="button secondary"
            disabled={recordingBusy}
            onClick={() => {
              setProsodyTarget("word");
              p.onWordListen(audio.url, word.id);
            }}
          >
            <Volume2 size={18} />
            {p.playing === `word:${word.id}`
              ? "Stop word audio"
              : "Listen to word"}
          </button>
          <small>Isolated human recording</small>
        </div>
      )}
      <section className="card-prosody">
        <button
          className="learning-link"
          aria-expanded={prosodyOpen}
          onClick={() => {
            autoOpened.current = false;
            setProsodyOpen(!prosodyOpen);
          }}
        >
          Pitch / tone pattern
        </button>
        {clip?.url && (
          <div hidden={!prosodyOpen || prosodyTarget !== "sentence"}>
            <NativePitchContour
              url={clip.url}
              range={p.range}
              cursor={p.playing === `lesson:${clip.id}` ? p.cursor : 0}
            />
          </div>
        )}
        {prosodyOpen && prosodyTarget === "word" && (
          <WordProsody word={word} sentenceUrl={clip?.url} range={p.range} />
        )}
      </section>
      {clip ? (
        <>
          <section
            className="card-native-example"
            aria-label="Native sentence example"
          >
            <h3>Listen to the sentence.</h3>
            <button
              className="button secondary"
              disabled={recordingBusy}
              onClick={() => {
                setProsodyTarget("sentence");
                p.onListen(clip.id);
              }}
            >
              <Headphones size={18} />
              {p.playing === `lesson:${clip.id}`
                ? "Stop sentence audio"
                : "Listen to native sentence"}
            </button>
            {showSentence && (
              <p lang={word.language} className="card-example-text">
                {clip.text}
              </p>
            )}
            <button
              className="learning-link"
              aria-expanded={showSentence}
              disabled={recordingBusy}
              onClick={() => setShowSentence(!showSentence)}
            >
              {showSentence ? "Hide sentence" : "Reveal sentence"}
            </button>
            {showSentence && (
              <>
                <button
                  className="learning-link"
                  aria-expanded={showReading}
                  disabled={recordingBusy}
                  onClick={() => setShowReading(!showReading)}
                >
                  {showReading ? "Hide reading" : "Show reading"}
                </button>
                {showReading && (
                  <p className="card-example-reading">{clip.reading}</p>
                )}
              </>
            )}
          </section>
          <section
            className="card-speaking"
            aria-label="Speaking practice (optional)"
          >
            {practiceOpen && (
              <SentencePractice
                clip={clip}
                range={p.range}
                deviceId={p.deviceId}
                onStop={p.onStop}
                onAttempt={p.onAttempt}
                onCompared={setAttempt}
                onAttemptListen={p.onAttemptListen}
                playing={p.playing}
                onBusyChange={(busy) => {
                  setRecordingBusy(busy);
                  p.onBusyChange(busy);
                }}
              />
            )}
            <button
              className="learning-link"
              disabled={recordingBusy}
              onClick={() => p.onMorePractice(clip)}
            >
              More practice options
            </button>
          </section>
        </>
      ) : (
        <p className="example-unavailable" role="status">
          A unique sentence example is not available for this word yet. You can
          still review its reading and meaning.
        </p>
      )}
      {!revealed && (
        <div className="card-reveal">
          <button
            className="button primary"
            disabled={recordingBusy}
            onClick={() => {
              setShowSentence(true);
              setRevealed(true);
            }}
          >
            <Eye size={18} /> Show meaning
          </button>
        </div>
      )}
      {revealed && (
        <section className="card-back" aria-label="Card meaning">
          <span className="learning-kicker">MEANING</span>
          <h3>{word.meaning}</h3>
          {clip && <p className="card-sentence-meaning">{clip.meaning}</p>}
          {clip && word.note && <p className="lesson-note">{word.note}</p>}
          <div className="anki-ratings">
            {(
              [
                ["again", "Again", "10 minutes"],
                ["hard", "Hard", "1 day"],
                ["good", "Good", "Keep learning"],
                ["easy", "Easy", "Longer interval"],
              ] as const
            ).map(([rating, label]) => (
              <button
                key={rating}
                className={`anki-rating rating-${rating}`}
                disabled={p.saving || recordingBusy}
                onClick={() => {
                  p.onStop();
                  p.onRate(rating, attempt, example?.id ?? "");
                }}
              >
                <strong>{p.saving ? "Saving…" : label}</strong>
                <small>{ratingDelay(p.state, word.id, rating)}</small>
                <ArrowRight size={14} />
              </button>
            ))}
          </div>
        </section>
      )}
      <details className="session-options">
        <summary>Session options</summary>
        <label>
          <input
            type="checkbox"
            checked={practiceOpen}
            disabled={recordingBusy}
            onChange={(e) => setPracticeOpen(e.target.checked)}
          />{" "}
          Show speaking practice
        </label>
        <label>
          <input
            type="checkbox"
            checked={autoProsody}
            onChange={(e) => setAutoProsody(e.target.checked)}
          />{" "}
          Show pitch / tone during playback
        </label>
      </details>
      <details className="lesson-credits">
        <summary>Audio sources and credits</summary>
        {word.curated && (
          <p>
            Curated vocabulary ·{" "}
            <a href={word.dictionarySource} target="_blank" rel="noreferrer">
              Dictionary reference
            </a>
          </p>
        )}
        {word.frequencyRank && (
          <p>
            OpenSubtitles frequency rank {word.frequencyRank}.{" "}
            <a href={word.dictionarySource} target="_blank" rel="noreferrer">
              Dictionary source · CC BY-SA 4.0
            </a>{" "}
            ·{" "}
            <a href={word.frequencySource} target="_blank" rel="noreferrer">
              Frequency source · CC BY-SA 4.0
            </a>
          </p>
        )}
        {audio && (
          <p>
            <strong>Isolated word:</strong> {audio.author} ·{" "}
            <a href={audio.source} target="_blank" rel="noreferrer">
              Source
            </a>{" "}
            ·{" "}
            <a href={audio.licenseUrl} target="_blank" rel="noreferrer">
              {audio.license}
            </a>
          </p>
        )}
        {clip && (
          <>
            <p>
              <strong>Native sentence:</strong> {clip.author} ·{" "}
              <a href={clip.source} target="_blank" rel="noreferrer">
                Source
              </a>{" "}
              ·{" "}
              <a href={clip.licenseUrl} target="_blank" rel="noreferrer">
                {clip.license}
              </a>
            </p>
            {clip.textLicense && (
              <p>
                Sentence text: {clip.textAuthor} ·{" "}
                <a href={clip.textLicenseUrl} target="_blank" rel="noreferrer">
                  {clip.textLicense}
                </a>
              </p>
            )}
          </>
        )}
      </details>
    </article>
  );
}
