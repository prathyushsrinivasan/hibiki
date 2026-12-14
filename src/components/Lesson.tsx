import {
  ArrowLeft,
  ArrowRight,
  AudioLines,
  Eye,
  EyeOff,
  Languages,
  Settings2,
  Volume2,
  Square,
} from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { expressionById, setById, wordById } from "../curriculum";
import { wordExampleById } from "../wordExamples";
import type { LearningState, LearningEvent } from "../learning";
import { ratingDelay } from "../learning";
import type { Attempt, Clip } from "../storage";
import type { VoiceRange } from "../analysisClient";
import { wordAudioFor } from "../wordAudio";
import SentencePractice from "./SentencePractice";
import WordProsody from "./WordProsody";
import { usePreference } from "../preferences";
import type { PlaybackOptions } from "../usePlayback";
import SentencePlayback, { useSentenceSection } from "./SentencePlayback";

export type CardAudio = {
  url: string;
  author: string;
  source: string;
  license: string;
  licenseUrl: string;
  kind: string;
};
type Props = {
  state: LearningState;
  clips: Clip[];
  saving: boolean;
  busy: boolean;
  playing: string;
  cursor: number;
  onSeek: (time: number) => void;
  range: VoiceRange;
  deviceId: string;
  speed: number;
  onSpeed: (speed: number) => void;
  onListen: (
    clipId: string,
    done?: () => void,
    options?: PlaybackOptions,
  ) => void;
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
  const lessonRef = useRef<HTMLElement>(null);
  useEffect(() => {
    lessonRef.current?.scrollIntoView({ block: "start" });
  }, [session.id, session.index]);
  return (
    <section
      ref={lessonRef}
      className="lesson anki-session"
      aria-label="Word card session"
    >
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
  const audio = wordAudioFor(word.id);
  const sentenceSection = useSentenceSection(clip?.duration);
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
  const prosodyLabel =
    word.language === "fr"
      ? prosodyTarget === "word"
        ? "French pronunciation"
        : "Sentence pitch"
      : "Pitch / tone pattern";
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
      p.state.onboarding?.paths?.[word.language]?.readingSupport ??
        p.state.onboarding?.level === "starting",
    );
  const titleRef = useRef<HTMLHeadingElement>(null);
  const meaningRef = useRef<HTMLHeadingElement>(null);
  const cardRef = useRef<HTMLElement>(null);
  const contentId = useId();
  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true });
    return p.onStop;
  }, [p.onStop]);
  useEffect(() => {
    if (revealed) {
      meaningRef.current?.focus({ preventScroll: true });
      cardRef.current?.closest(".lesson")?.scrollIntoView({ block: "start" });
    }
  }, [revealed]);
  return (
    <article
      ref={cardRef}
      className={`lesson-card word-study-card${revealed ? " is-revealed" : ""}`}
    >
      <div className="card-stages" role="group" aria-label="Card steps">
        <span aria-current={!revealed ? "step" : undefined}>
          1 <span>Practice</span>
        </span>
        <span className="card-stage-line" aria-hidden="true" />
        <span aria-current={revealed ? "step" : undefined}>
          2 <span>Remember</span>
        </span>
      </div>
      <div className="card-word-front">
        <div className="card-block-header">
          <span className="card-block-label">Word</span>
          <div className="card-icon-controls">
            {audio && (
              <button
                className="card-icon-button"
                aria-label={
                  p.playing === `word:${word.id}`
                    ? "Stop word audio"
                    : "Listen to word"
                }
                title={
                  p.playing === `word:${word.id}`
                    ? "Stop word audio"
                    : "Listen to word"
                }
                disabled={recordingBusy}
                onClick={() => {
                  setProsodyTarget("word");
                  p.onWordListen(audio.url, word.id);
                }}
              >
                {p.playing === `word:${word.id}` ? (
                  <Square size={19} />
                ) : (
                  <Volume2 size={21} />
                )}
              </button>
            )}
            {!revealed && (
              <button
                className="card-icon-button"
                aria-label={prosodyLabel}
                title={prosodyLabel}
                aria-expanded={prosodyOpen}
                aria-controls={`${contentId}-${prosodyTarget}-prosody`}
                onClick={() => {
                  autoOpened.current = false;
                  setProsodyOpen(!prosodyOpen);
                }}
              >
                <AudioLines size={21} />
              </button>
            )}
          </div>
        </div>
        <h2 tabIndex={-1} ref={titleRef} lang={word.language}>
          {word.text}
        </h2>
        <span>{word.reading}</span>
        {word.partOfSpeech && (
          <small className="word-part">{word.partOfSpeech}</small>
        )}
      </div>
      <div className="card-practice-step" hidden={revealed}>
        {clip ? (
          <>
            <section
              className="card-native-example"
              aria-label="Native sentence example"
            >
              <div className="card-block-header">
                <h3 className="card-block-label">Sentence</h3>
                <div className="card-icon-controls">
                  <button
                    className="card-icon-button"
                    aria-label={
                      p.playing === `lesson:${clip.id}`
                        ? "Stop sentence audio"
                        : "Listen to native sentence"
                    }
                    title={
                      p.playing === `lesson:${clip.id}`
                        ? "Stop sentence audio"
                        : "Listen to native sentence"
                    }
                    disabled={recordingBusy}
                    onClick={() => {
                      setProsodyTarget("sentence");
                      p.onListen(clip.id);
                    }}
                  >
                    {p.playing === `lesson:${clip.id}` ? (
                      <Square size={19} />
                    ) : (
                      <Volume2 size={21} />
                    )}
                  </button>
                  <button
                    className="card-icon-button"
                    aria-label={
                      showSentence ? "Hide sentence" : "Reveal sentence"
                    }
                    title={showSentence ? "Hide sentence" : "Reveal sentence"}
                    aria-expanded={showSentence}
                    aria-controls={`${contentId}-sentence`}
                    disabled={recordingBusy}
                    onClick={() => setShowSentence(!showSentence)}
                  >
                    {showSentence ? <EyeOff size={21} /> : <Eye size={21} />}
                  </button>
                  {showSentence && (
                    <>
                      <button
                        className="card-icon-button"
                        aria-label={
                          showReading ? "Hide reading" : "Show reading"
                        }
                        title={showReading ? "Hide reading" : "Show reading"}
                        aria-expanded={showReading}
                        aria-controls={`${contentId}-reading`}
                        disabled={recordingBusy}
                        onClick={() => setShowReading(!showReading)}
                      >
                        <Languages size={21} />
                      </button>
                    </>
                  )}
                </div>
              </div>
              <div
                className="card-sentence-content"
                id={`${contentId}-sentence`}
              >
                {showSentence ? (
                  <>
                    <p lang={word.language} className="card-example-text">
                      {clip.text}
                    </p>
                    <p
                      id={`${contentId}-reading`}
                      className="card-example-reading"
                      hidden={!showReading}
                    >
                      {clip.reading}
                    </p>
                  </>
                ) : (
                  <span
                    className="card-sentence-hidden"
                    aria-label="Sentence hidden"
                  >
                    Listen first, then reveal the sentence with the eye button.
                  </span>
                )}
              </div>
            </section>
            <SentencePlayback
              scrollOnPlay
              clip={clip}
              sectionState={sentenceSection}
              graphId={`${contentId}-sentence-prosody`}
              range={p.range}
              cursor={p.cursor}
              onSeek={p.onSeek}
              graphOpen={prosodyOpen && prosodyTarget === "sentence"}
              onShowGraph={() => setProsodyTarget("sentence")}
              speed={p.speed}
              onSpeed={p.onSpeed}
              playing={p.playing === `lesson:${clip.id}`}
              disabled={recordingBusy}
              onStop={p.onStop}
              onPlay={(options) => {
                setProsodyTarget("sentence");
                p.onListen(clip.id, undefined, options);
              }}
            />
            <section
              className="card-word-prosody"
              id={`${contentId}-word-prosody`}
              hidden={revealed || !prosodyOpen || prosodyTarget !== "word"}
            >
              {prosodyOpen && prosodyTarget === "word" && (
                <WordProsody
                  word={word}
                  sentenceUrl={clip?.url}
                  wordUrl={word.packId ? audio?.url : undefined}
                  cursor={p.playing === `word:${word.id}` ? p.cursor : 0}
                  range={p.range}
                />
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
            </section>
          </>
        ) : (
          <p className="example-unavailable" role="status">
            A unique sentence example is not available for this word yet. You
            can still review its reading and meaning.
          </p>
        )}
        {!revealed && (
          <div className="card-reveal">
            <button
              className="button primary"
              disabled={recordingBusy}
              onClick={() => {
                p.onStop();
                setRevealed(true);
              }}
            >
              Show meaning <ArrowRight size={18} />
            </button>
          </div>
        )}
      </div>
      {revealed && (
        <section className="card-back" aria-label="Card meaning">
          <div className="card-meaning-pair">
            <h3 className="card-block-label" ref={meaningRef} tabIndex={-1}>
              Word meaning
            </h3>
            <p className="card-word-meaning">{word.meaning}</p>
          </div>
          {clip && (
            <div className="card-meaning-pair">
              <div className="card-block-header">
                <h3 className="card-block-label">Sentence meaning</h3>
                <button
                  className="card-icon-button"
                  aria-label={
                    p.playing === `lesson:${clip.id}`
                      ? "Stop sentence audio"
                      : "Listen to native sentence"
                  }
                  title={
                    p.playing === `lesson:${clip.id}`
                      ? "Stop sentence audio"
                      : "Listen to native sentence"
                  }
                  disabled={recordingBusy}
                  onClick={() => {
                    setProsodyTarget("sentence");
                    p.onListen(clip.id);
                  }}
                >
                  {p.playing === `lesson:${clip.id}` ? (
                    <Square size={19} />
                  ) : (
                    <Volume2 size={21} />
                  )}
                </button>
              </div>
              <p className="card-recall-sentence" lang={word.language}>
                {clip.text}
              </p>
              <p className="card-sentence-meaning">{clip.meaning}</p>
              <SentencePlayback
                scrollOnPlay
                clip={clip}
                sectionState={sentenceSection}
                range={p.range}
                cursor={p.cursor}
                onSeek={p.onSeek}
                graphOpen={prosodyOpen && prosodyTarget === "sentence"}
                onShowGraph={() => setProsodyTarget("sentence")}
                speed={p.speed}
                onSpeed={p.onSpeed}
                playing={p.playing === `lesson:${clip.id}`}
                disabled={recordingBusy}
                onStop={p.onStop}
                onPlay={(options) => {
                  setProsodyTarget("sentence");
                  p.onListen(clip.id, undefined, options);
                }}
              />
            </div>
          )}
          {clip && word.note && (
            <details className="card-usage-note">
              <summary>Usage note</summary>
              <p className="lesson-note">{word.note}</p>
            </details>
          )}
          <h3 className="card-rating-question">How well did you remember?</h3>
          <div className="anki-ratings">
            {(
              [
                ["again", "Again"],
                ["hard", "Hard"],
                ["good", "Good"],
                ["easy", "Easy"],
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
              </button>
            ))}
          </div>
          <button
            className="learning-link card-back-to-practice"
            disabled={p.saving}
            onClick={() => {
              setRevealed(false);
              titleRef.current?.focus({ preventScroll: true });
            }}
          >
            <ArrowLeft size={16} /> Back to practice
          </button>
        </section>
      )}
      <details className="session-options">
        <summary>
          <Settings2 size={16} /> Session options
        </summary>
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
          {word.language === "fr"
            ? "Show pronunciation tips and pitch during playback"
            : "Show pitch / tone during playback"}
        </label>
        {clip && (
          <button
            className="learning-link"
            disabled={recordingBusy}
            onClick={() => p.onMorePractice(clip)}
          >
            More practice options
          </button>
        )}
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
        {word.packId && word.language !== "fr" && (
          <p>
            Word reading and meaning:{" "}
            <a href={word.dictionarySource} target="_blank" rel="noreferrer">
              {word.language === "ja"
                ? "JMdict / James William Breen and EDRDG"
                : "CC-CEDICT contributors and MDBG"}{" "}
              · CC BY-SA 4.0
            </a>
            . Teaching level and reading aid have not had native editorial
            review.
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
            {clip.language === "fr" &&
              clip.sources?.map((source) => (
                <p key={source.url}>
                  {source.author} ·{" "}
                  <a href={source.url} target="_blank" rel="noreferrer">
                    {source.text}
                  </a>
                </p>
              ))}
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
