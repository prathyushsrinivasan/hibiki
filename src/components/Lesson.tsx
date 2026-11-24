import { ArrowLeft, ArrowRight, Eye, Headphones, Volume2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { expressionById, setById, wordById } from "../curriculum";
import type { LearningState, LearningEvent } from "../learning";
import { ratingDelay } from "../learning";
import type { Attempt, Clip } from "../storage";
import type { VoiceRange } from "../analysisClient";
import wordAudio from "../word-audio.json";
import SentencePractice from "./SentencePractice";
import WordProsody from "./WordProsody";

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
  const clip = p.clips.find(
    (c) => c.id === (word.exampleClipId ?? word.clipId),
  )!;
  const example = [...expressionById.values()].find(
    (e) => e.clipId === clip.id,
  );
  const audio = isolated[word.id];
  const [revealed, setRevealed] = useState(false),
    [attempt, setAttempt] = useState<Attempt | null>(null);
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
      <div className="card-word-heading">
        <span className="learning-kicker">
          {step.review ? "SPACED REVIEW" : "ONE WORD, IN CONTEXT"}
        </span>
        <span className="learning-pill">
          {word.language === "ja"
            ? "Japanese · pitch accent"
            : "Mandarin · tones"}
        </span>
      </div>
      <div className="card-word-front">
        <h2 tabIndex={-1} ref={titleRef} lang={word.language}>
          {word.text}
        </h2>
        <span>{word.reading}</span>
      </div>
      <div className="card-isolated">
        <div className="card-step-title">
          <span>01</span>
          <h3>Listen to the word.</h3>
        </div>
        <button
          className="button secondary"
          disabled={recordingBusy}
          onClick={() => p.onWordListen(audio.url, word.id)}
        >
          <Volume2 size={18} />
          {p.playing === `word:${word.id}`
            ? "Stop word audio"
            : "Listen to word"}
        </button>
        <small>Isolated human recording</small>
      </div>
      <WordProsody word={word} />
      <section
        className="card-native-example"
        aria-label="Native sentence example"
      >
        <div className="card-step-title">
          <span>02</span>
          <h3>Hear it in a sentence.</h3>
        </div>
        <p lang={word.language} className="card-example-text">
          {clip.text}
        </p>
        <button
          className="learning-link"
          aria-expanded={showReading}
          disabled={recordingBusy}
          onClick={() => setShowReading(!showReading)}
        >
          {showReading ? "Hide reading" : "Show reading"}
        </button>
        {showReading && <p className="card-example-reading">{clip.reading}</p>}
        <button
          className="button secondary"
          disabled={recordingBusy}
          onClick={() => p.onListen(clip.id)}
        >
          <Headphones size={18} />
          {p.playing === `lesson:${clip.id}`
            ? "Stop sentence audio"
            : "Listen to native sentence"}
        </button>
      </section>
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
      {!revealed && (
        <div className="card-reveal">
          <button
            className="button primary"
            disabled={recordingBusy || !attempt?.result}
            onClick={() => setRevealed(true)}
          >
            <Eye size={18} /> Show meaning
          </button>
          <p>
            {attempt?.result
              ? "Compare your delivery above, then reveal the meaning."
              : "Repeat the example first. Your delivery feedback appears before the meaning."}
          </p>
          <details>
            <summary>Having microphone trouble?</summary>
            <p>
              You can reveal the card without recording. It won’t count as
              recorded speaking practice.
            </p>
            <button
              className="learning-link"
              disabled={recordingBusy}
              onClick={() => setRevealed(true)}
            >
              Reveal without recording
            </button>
          </details>
        </div>
      )}
      {revealed && (
        <section className="card-back" aria-label="Card meaning">
          <span className="learning-kicker">MEANING</span>
          <h3>{word.meaning}</h3>
          <p className="card-sentence-meaning">{clip.meaning}</p>
          {word.note && <p className="lesson-note">{word.note}</p>}
          <p className="learning-muted">
            How well did you remember the meaning before revealing? Your rating
            schedules this word; the audio estimate describes delivery.
          </p>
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
      <details className="lesson-credits">
        <summary>Audio sources and credits</summary>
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
      </details>
    </article>
  );
}
