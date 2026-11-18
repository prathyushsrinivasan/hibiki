import {
  ArrowDownToLine,
  ArrowRight,
  AudioLines,
  BookOpen,
  Check,
  CircleHelp,
  Clock3,
  Ear,
  Headphones,
  LoaderCircle,
  Mic,
  Pause,
  Play,
  Repeat2,
  ShieldCheck,
  Sparkles,
  Square,
  Volume2,
} from "lucide-react";
import type { RefObject } from "react";
import type { Analysis, Comparison, PitchPoint } from "../audio";
import type { Attempt, Clip } from "../storage";
import type { PlaybackOptions } from "../usePlayback";
import type { RecordState } from "../useRecorder";
import LanguageNotes from "./LanguageNotes";
import PitchChart from "./PitchChart";
import Wave from "./Wave";
const fmt = (n: number) => `${n.toFixed(1)}s`;
const shortDate = (n: number) =>
  new Date(n).toLocaleDateString(undefined, { month: "short", day: "numeric" });
type Props = {
  queueIds: string[];
  queueIndex: number;
  busy: boolean;
  nextQueue: () => void;
  setQueueIds: (v: string[]) => void;
  startQueue: () => void;
  selected: Clip;
  language: "ja" | "zh";
  loading: boolean;
  reference: Analysis | null;
  best: number;
  setModal: (v: "help" | null) => void;
  playing: string;
  refUrl: string;
  play: (url: string, name: string, then?: () => void) => void;
  cursor: number;
  speed: number;
  setSpeed: (v: number) => void;
  audioRef: RefObject<HTMLAudioElement | null>;
  loop: boolean;
  setLoop: (v: boolean) => void;
  sectionStart: number;
  setSectionStart: (v: number) => void;
  sectionEnd: number;
  setSectionEnd: (v: number) => void;
  startPlayback: (url: string, name: string, options?: PlaybackOptions) => void;
  seek: (v: number) => void;
  absolute: boolean;
  setAbsolute: (v: boolean) => void;
  normalized: boolean;
  setNormalized: (v: boolean) => void;
  clipAttempts: Attempt[];
  loadBaseline: (id: string) => Promise<void>;
  baseline: Analysis | null;
  recorded: Analysis | null;
  live: PitchPoint[];
  result: Comparison | null;
  recordState: RecordState;
  countdown: number;
  elapsed: number;
  record: () => void;
  importing: boolean;
  level: number;
  clipping: boolean;
  takeUrl: string;
  comparePlayback: () => void;
  downloadTake: () => void;
  importTake: (file: File | undefined) => Promise<void>;
  status: string;
  clips: Clip[];
  choose: (clip: Clip) => void;
  setView: (v: "library") => void;
};
export default function PracticeStudio({
  queueIds,
  queueIndex,
  busy,
  nextQueue,
  setQueueIds,
  startQueue,
  selected,
  language,
  loading,
  reference,
  best,
  setModal,
  playing,
  refUrl,
  play,
  cursor,
  speed,
  setSpeed,
  audioRef,
  loop,
  setLoop,
  sectionStart,
  setSectionStart,
  sectionEnd,
  setSectionEnd,
  startPlayback,
  seek,
  absolute,
  setAbsolute,
  normalized,
  setNormalized,
  clipAttempts,
  loadBaseline,
  baseline,
  recorded,
  live,
  result,
  recordState,
  countdown,
  elapsed,
  record,
  importing,
  level,
  clipping,
  takeUrl,
  comparePlayback,
  downloadTake,
  importTake,
  status,
  clips,
  choose,
  setView,
}: Props) {
  return (
    <>
      <div className="review-session">
        <div>
          <strong>
            {queueIds.length
              ? `Review ${queueIndex + 1} of ${queueIds.length}`
              : "A little practice, chosen for you"}
          </strong>
          <p>
            {queueIds.length
              ? "Listen, record, then move to the next phrase."
              : "Start with new phrases, then revisit older or difficult ones."}
          </p>
        </div>
        {queueIds.length ? (
          <div>
            <button
              disabled={busy}
              className="button primary"
              onClick={nextQueue}
            >
              {queueIndex + 1 === queueIds.length
                ? "Finish session"
                : "Next phrase"}
            </button>
            <button
              disabled={busy}
              className="button secondary"
              onClick={() => setQueueIds([])}
            >
              End session
            </button>
          </div>
        ) : (
          <button
            disabled={busy}
            className="button secondary"
            onClick={startQueue}
          >
            Start review
          </button>
        )}
      </div>
      <div className="studio-grid">
        <section className="practice-main">
          <div className="phrase-card">
            <div className="phrase-top">
              <span className="tag">
                <i /> {selected.category.toUpperCase()}
              </span>
              <span className="clip-number">
                {selected?.blob || selected?.local
                  ? "YOUR AUDIO"
                  : `${language === "ja" ? "日本語" : "普通话"} · HUMAN RECORDING`}
              </span>
            </div>
            <div className="phrase-content">
              <div>
                <h2 lang={language}>{selected?.text}</h2>
                {selected?.reading && (
                  <p className="romanization">{selected.reading}</p>
                )}
                <p className="translation">
                  {selected?.meaning || "Your own listening material"}
                </p>
              </div>
              <div className="phrase-decoration" aria-hidden="true">
                <span>響</span>
                <i />
                <i />
              </div>
            </div>
            <LanguageNotes
              clip={selected}
              duration={reference?.duration ?? 1}
              onPlay={(start, end, name) => {
                if (!busy) startPlayback(refUrl, name, { start, end });
              }}
            />
            <div className="phrase-footer">
              <span>
                <Headphones size={15} />
                {loading
                  ? "Preparing audio…"
                  : reference
                    ? `${fmt(reference.duration)} · ${language === "ja" ? "Pitch & intonation" : "Tone & intonation"}`
                    : "Audio unavailable"}
              </span>
              {best > 0 ? (
                <span className="best">
                  <Sparkles size={14} /> Personal best: {best}%
                </span>
              ) : (
                <span>One phrase. As many tries as you need.</span>
              )}
            </div>
          </div>
          <div className="audio-card">
            <div className="section-label">
              <span className="step-number">01</span>
              <h3>Listen & absorb</h3>
              <span className="tiny-label">THE ORIGINAL</span>
            </div>
            <div className="audio-player">
              <button
                className="round-play"
                aria-label={
                  playing === "reference" ? "Pause reference" : "Play reference"
                }
                disabled={!refUrl || busy || loading}
                onClick={() => play(refUrl, "reference")}
              >
                {loading ? (
                  <LoaderCircle className="spin" size={21} />
                ) : playing === "reference" ? (
                  <Pause size={20} fill="currentColor" />
                ) : (
                  <Play size={20} fill="currentColor" />
                )}
              </button>
              <Wave
                values={reference?.waveform}
                active={playing === "reference"}
              />
              <span className="audio-duration">
                {reference ? fmt(reference.duration) : "—"}
              </span>
            </div>
            {reference && (
              <div className="seek-control">
                <label>
                  Playback position
                  <input
                    aria-label="Reference playback position"
                    type="range"
                    min="0"
                    max={reference.duration}
                    step="0.01"
                    value={
                      playing === "reference"
                        ? Math.min(cursor, reference.duration)
                        : 0
                    }
                    onChange={(e) => {
                      const time = Number(e.target.value);
                      if (playing === "reference") seek(time);
                      else
                        startPlayback(refUrl, "reference", {
                          start: time,
                        });
                    }}
                  />
                </label>
              </div>
            )}
            <div className="player-footer">
              <p>Listen for the melody, not just the words.</p>
              <div className="player-options">
                <label>
                  <span className="sr-only" id="playback-speed-label">
                    Playback speed
                  </span>
                  <select
                    aria-labelledby="playback-speed-label"
                    value={speed}
                    disabled={busy}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setSpeed(v);
                      if (audioRef.current) audioRef.current.playbackRate = v;
                    }}
                  >
                    <option value="0.6">0.6× speed</option>
                    <option value="0.8">0.8× speed</option>
                    <option value="1">1× speed</option>
                  </select>
                </label>
                <button
                  className={loop ? "option active" : "option"}
                  aria-label="Loop reference audio"
                  aria-pressed={loop}
                  onClick={() => setLoop(!loop)}
                >
                  <Repeat2 size={17} />
                </button>
              </div>
            </div>
            {reference && (
              <details className="section-loop">
                <summary>Loop a difficult section</summary>
                <div className="trim-fields">
                  <label>
                    From (seconds)
                    <input
                      type="number"
                      min="0"
                      max={reference.duration}
                      step="0.1"
                      value={sectionStart}
                      onChange={(e) => setSectionStart(Number(e.target.value))}
                    />
                  </label>
                  <label>
                    To (seconds)
                    <input
                      type="number"
                      min="0"
                      max={reference.duration}
                      step="0.1"
                      value={sectionEnd}
                      onChange={(e) => setSectionEnd(Number(e.target.value))}
                    />
                  </label>
                </div>
                <button
                  className="button secondary"
                  disabled={
                    busy ||
                    !Number.isFinite(sectionStart) ||
                    !Number.isFinite(sectionEnd) ||
                    sectionStart < 0 ||
                    sectionEnd > reference.duration ||
                    sectionEnd - sectionStart < 0.1
                  }
                  onClick={() =>
                    startPlayback(refUrl, "section loop", {
                      start: sectionStart,
                      end: sectionEnd,
                      repeat: true,
                    })
                  }
                >
                  {playing === "section loop"
                    ? "Stop section loop"
                    : "Loop selection"}
                </button>
              </details>
            )}
          </div>
          <div className="comparison-card">
            <div className="section-label">
              <span className="step-number">02</span>
              <h3>See the melody</h3>
              <button
                className="info-button"
                aria-label="About pitch comparison"
                onClick={() => setModal("help")}
              >
                <CircleHelp size={16} />
              </button>
              <label className="chart-mode">
                <input
                  type="checkbox"
                  checked={absolute}
                  onChange={(e) => setAbsolute(e.target.checked)}
                />{" "}
                Absolute Hz
              </label>
            </div>
            <div className="chart-controls">
              <label>
                <input
                  type="checkbox"
                  checked={normalized}
                  onChange={(e) => setNormalized(e.target.checked)}
                />{" "}
                Fit both voices to phrase length
              </label>
              <label>
                Past attempt
                <select
                  aria-label="Past attempt overlay"
                  onChange={(e) => void loadBaseline(e.target.value)}
                >
                  <option value="">None</option>
                  {clipAttempts.map((a, i) => (
                    <option key={a.id} value={a.id}>
                      {i === 0
                        ? "Latest"
                        : i === clipAttempts.length - 1
                          ? "First"
                          : "Attempt"}{" "}
                      | {shortDate(a.date)} | {a.result?.overall ?? "-"}%
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="chart-legend">
              <span>
                <i className="reference-dot" />
                Original voice
              </span>
              <span>
                <i className="attempt-dot" />
                {recorded ? "Your voice" : "Your voice will appear here"}
              </span>
              <span className="chart-unit">
                {absolute ? "FREQUENCY · Hz" : "RELATIVE PITCH · SEMITONES"}
              </span>
            </div>
            <PitchChart
              reference={reference}
              attempt={recordState === "recording" ? null : recorded}
              live={live}
              absolute={absolute}
              cursor={cursor}
              baseline={baseline}
              normalized={normalized && !live.length}
              cursorDuration={
                playing.includes("your")
                  ? recorded?.duration
                  : reference?.duration
              }
              onSeek={(time) => {
                if (!busy) {
                  if (!playing)
                    startPlayback(refUrl, "reference", {
                      start: time,
                    });
                  else seek(time);
                }
              }}
            />
            <div className="chart-caption">
              <AudioLines size={15} />
              <span>
                {recorded
                  ? absolute
                    ? "Actual frequency in hertz. Different vocal registers are expected."
                    : "Compare rises, falls, and pauses. Each voice is centered on its own median pitch."
                  : "Follow the green line. Notice where the speaker’s voice rises and falls."}
              </span>
            </div>
          </div>
          <div
            className={`record-card ${recordState === "recording" ? "is-recording" : ""}`}
          >
            <div className="section-label">
              <span className="step-number">03</span>
              <h3>Make it yours</h3>
              {recordState === "recording" && (
                <span className="recording-indicator">
                  <i /> RECORDING {elapsed.toFixed(1)}s
                </span>
              )}
            </div>
            <div className="record-content">
              <div>
                <strong>
                  {recordState === "requesting"
                    ? "Connecting your microphone…"
                    : recordState === "countdown"
                      ? `Get ready… ${countdown}`
                      : recordState === "recording"
                        ? "You’re on. Follow the rhythm."
                        : recordState === "analyzing"
                          ? "Finding the shape of your voice…"
                          : recorded
                            ? "Listen back. Notice. Try again."
                            : "Your turn. Echo what you heard."}
                </strong>
                <p>
                  {recordState === "recording" ? (
                    "Tap stop when you finish."
                  ) : (
                    <>
                      Match the pace and pitch movement.{" "}
                      <span>Headphones help.</span>
                    </>
                  )}
                </p>
              </div>
              <button
                className={`button record-button ${recordState === "recording" ? "stop-button" : ""}`}
                disabled={
                  loading ||
                  !reference ||
                  recordState === "analyzing" ||
                  importing
                }
                onClick={() => void record()}
              >
                {recordState === "recording" ? (
                  <Square size={17} fill="currentColor" />
                ) : busy ? (
                  <LoaderCircle className="spin" size={18} />
                ) : (
                  <Mic size={18} />
                )}{" "}
                {recordState === "recording"
                  ? "Stop recording"
                  : recordState === "requesting"
                    ? "Cancel"
                    : recordState === "countdown"
                      ? `Cancel (${countdown})`
                      : recordState === "analyzing"
                        ? "Analyzing…"
                        : recorded
                          ? "Record again"
                          : "Start recording"}
              </button>
            </div>
            {recordState === "recording" && (
              <div className="record-level">
                <label>
                  Microphone level <meter min="0" max="1" value={level} />
                </label>
                <p role="status">
                  {clipping
                    ? "Input is clipping. Move a little farther from the microphone."
                    : level < 0.02
                      ? "Very quiet input. Move closer to your microphone."
                      : "Microphone is picking up your voice."}
                </p>
              </div>
            )}
            <p className="sr-only" role="status" aria-live="polite">
              {recordState === "countdown"
                ? `Recording starts in ${countdown}`
                : recordState === "recording"
                  ? "Recording started. Activate Stop recording to finish."
                  : recordState === "analyzing" || importing
                    ? "Analyzing your voice."
                    : "Ready to record."}
            </p>
            {takeUrl && (
              <div className="take-actions">
                <button
                  disabled={busy}
                  onClick={() => play(takeUrl, "your take")}
                >
                  <Volume2 size={16} />
                  {playing === "your take"
                    ? "Stop playback"
                    : "Hear your voice"}
                </button>
                <button disabled={busy} onClick={comparePlayback}>
                  <Repeat2 size={16} />
                  Compare A → B
                </button>
                <button
                  disabled={busy}
                  onClick={downloadTake}
                  aria-label="Download your recording"
                >
                  <ArrowDownToLine size={16} />
                </button>
              </div>
            )}
            <div className="record-footnote">
              <ShieldCheck size={13} />
              <span>Audio stays on your device.</span>
              <label className={busy ? "text-button disabled" : "text-button"}>
                Import an attempt
                <input
                  type="file"
                  accept="audio/*,.m4a,.webm"
                  disabled={busy || !reference}
                  onChange={(e) => {
                    void importTake(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </label>
            </div>
          </div>
          {result && (
            <div className="result-card" role="status">
              <div className="result-heading">
                <span className="score-circle">
                  {result.overall}
                  <small>%</small>
                </span>
                <div>
                  <span className="eyebrow">YOUR LATEST COMPARISON</span>
                  <h3>
                    {result.overall >= 85
                      ? "The melody is coming together."
                      : result.overall >= 60
                        ? "You’re finding the shape."
                        : "A little closer with every listen."}
                  </h3>
                  <p>
                    {result.pace > 1.15
                      ? "Try speaking a little faster to match the original."
                      : result.pace < 0.85
                        ? "Give the phrase more room. Try a slightly slower pace."
                        : result.pitch < 75
                          ? "Listen once more for the biggest rise or fall."
                          : "Keep listening for the small rises, falls, and pauses."}
                  </p>
                </div>
              </div>
              <div className="score-details">
                <span>
                  Pitch shape <strong>{result.pitch}%</strong>
                </span>
                <span>
                  Speaking pace <strong>{result.timing}%</strong>
                </span>
                <span>
                  Your duration{" "}
                  <strong>{recorded ? fmt(recorded.duration) : "—"}</strong>
                </span>
              </div>
              {result.sections && (
                <div className="section-feedback">
                  <h4>Listen more closely</h4>
                  {result.sections.slice(0, 3).map((section, i) => (
                    <div key={i}>
                      <p>
                        <strong>
                          {section.start.toFixed(1)}-{section.end.toFixed(1)}s
                        </strong>{" "}
                        | {section.note}
                      </p>
                      <button
                        className="button secondary"
                        disabled={busy}
                        onClick={() =>
                          startPlayback(refUrl, `feedback-${i}`, {
                            start: section.start,
                            end: section.end,
                            then: () =>
                              startPlayback(takeUrl, `your feedback-${i}`, {
                                start: section.attemptStart,
                                end: section.attemptEnd,
                              }),
                          })
                        }
                      >
                        Hear original then your section
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <small>
                A practice estimate of pitch and timing. It does not assess
                words, pronunciation, or fluency.
              </small>
            </div>
          )}
          {status && (
            <p className="save-status" role="status">
              <Check size={14} />
              {status}
            </p>
          )}
        </section>
        <aside className="studio-aside">
          <div className="session-card">
            <div className="aside-title">
              <h3>In your rotation</h3>
              <BookOpen size={17} />
            </div>
            <p>A few everyday sounds to start with.</p>
            <div className="rotation-list">
              {clips
                .filter((c) => c.language === language)
                .slice(0, 4)
                .map((clip, i) => (
                  <button
                    key={clip.id}
                    disabled={busy}
                    onClick={() => choose(clip)}
                    className={
                      selected?.id === clip.id
                        ? "rotation-item current"
                        : "rotation-item"
                    }
                  >
                    <span className="rotation-index">
                      {selected?.id === clip.id ? (
                        <AudioLines size={17} />
                      ) : (
                        String(i + 1).padStart(2, "0")
                      )}
                    </span>
                    <span>
                      <strong lang={language}>{clip.text}</strong>
                      <small>
                        {clip.meaning || clip.reading || "Your audio"}
                      </small>
                    </span>
                    {selected?.id === clip.id ? (
                      <span className="now-dot" />
                    ) : (
                      <Play size={13} />
                    )}
                  </button>
                ))}
            </div>
            <button
              className="browse-link"
              disabled={busy}
              onClick={() => setView("library")}
            >
              Explore audio library <ArrowRight size={16} />
            </button>
          </div>
          <div className="tip-card">
            <span className="tip-icon">
              <Ear size={24} />
            </span>
            <span className="eyebrow">A NOTE FOR YOUR PRACTICE</span>
            <h3>Borrow the melody.</h3>
            <p>
              Before you say the words, try humming the phrase. Feel its rhythm.
              Then let the words follow.
            </p>
            <div className="tip-lines" aria-hidden="true">
              <svg viewBox="0 0 220 40">
                <path
                  d="M0 29 Q25 30 43 16 T80 21 T120 12 T160 24 T220 8"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                />
                <path
                  d="M0 34 Q25 35 43 21 T80 26 T120 17 T160 29 T220 13"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1"
                  opacity=".25"
                />
              </svg>
            </div>
          </div>
          <div className="session-mini">
            <span>
              <Clock3 size={16} /> THIS PHRASE
            </span>
            <div>
              <strong>{clipAttempts.length}</strong>
              <p>
                practice {clipAttempts.length === 1 ? "attempt" : "attempts"}
              </p>
            </div>
            <small>
              {clipAttempts.length
                ? "You’re building familiarity, one listen at a time."
                : "Your first attempt is a fresh beginning."}
            </small>
          </div>
        </aside>
      </div>
      <div className="studio-footer">
        <span className="mini-brand">
          <AudioLines size={16} /> A listening practice, not a perfection test.
        </span>
        <button onClick={() => setModal("help")}>
          How it works <ArrowRight size={14} />
        </button>
      </div>
    </>
  );
}
