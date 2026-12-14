import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  Flag,
  Layers3,
  Search,
  SlidersHorizontal,
  Volume2,
} from "lucide-react";
import { useEffect, useState } from "react";
import {
  expressionById,
  wordById,
  setById,
  availableSets,
  availableWords,
} from "../curriculum";
import { isWordAvailable, canonicalWordId } from "../optionalContent";
import type { LearningLanguage, WordSet } from "../curriculum";
import {
  dueWords,
  dailyLearning,
  learningEvidence,
  recommendedSet,
  startDailyLesson,
  wordMemory,
} from "../learning";
import type { LearningState } from "../learning";
import type { Clip } from "../storage";
import WordProsody from "./WordProsody";
import SentencePlayback from "./SentencePlayback";
import type { PlaybackOptions } from "../usePlayback";
import type { VoiceRange } from "../analysisClient";
import { wordAudioFor } from "../wordAudio";
import { wordExampleById } from "../wordExamples";
import { languageName, searchText } from "../languages";
import { SuzuCheer } from "./SuzuCheer";
import suzuIcon from "../suzu-icon.png";

type Props = {
  browse?: boolean;
  onBrowse: () => void;
  onMeetSuzu: () => void;
  onAudio: () => void;
  state: LearningState;
  language: LearningLanguage;
  saving: boolean;
  clips: Clip[];
  playing: string;
  cursor: number;
  range: VoiceRange;
  speed: number;
  onSpeed: (speed: number) => void;
  onStop: () => void;
  onSeek: (time: number) => void;
  onStart: (id: string) => void;
  onStartToday: () => void;
  onResume: () => void;
  onEnd: () => void;
  onSetup: (level: "starting" | "some", dailyWords: 3 | 5 | 8) => void;
  onConfigure: () => void;
  onListen: (
    clipId: string,
    done?: () => void,
    options?: PlaybackOptions,
  ) => void;
  onWordListen: (url: string, id: string) => void;
  onReportWord: (wordId: string) => void;
  now: number;
};

export function LearningEvidence({
  state,
  language,
}: Pick<Props, "state" | "language">) {
  const evidence = learningEvidence(state, language);
  return (
    <section className="learning-evidence" aria-label="Learning evidence">
      <h2>Your learning</h2>
      <div className="evidence-grid">
        {[
          [evidence.encountered, "Words reviewed"],
          [dueWords(state, language).length, "Due for review"],
          [evidence.sessions, "Sessions completed"],
        ].map(([count, label]) => (
          <div key={label}>
            <strong>{count}</strong>
            <span>{label}</span>
          </div>
        ))}
      </div>
      {state.sessions.some((session) =>
        session.setId.startsWith(language + "-"),
      ) && (
        <div className="recent-sessions">
          <h3>Recent sessions</h3>
          <ul>
            {state.sessions
              .filter((session) => session.setId.startsWith(language + "-"))
              .slice(-5)
              .reverse()
              .map((session) => (
                <li key={session.id}>
                  <span>{setById.get(session.setId)?.title}</span>
                  <time dateTime={new Date(session.finishedAt).toISOString()}>
                    {new Date(session.finishedAt).toLocaleDateString()}
                  </time>
                </li>
              ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function SetCard({
  set,
  state,
  saving,
  onStart,
}: { set: WordSet } & Pick<Props, "state" | "saving" | "onStart">) {
  const seen = set.wordIds.filter(
    (id) => wordMemory(state.events, id).seen,
  ).length;
  const completed = seen === set.wordIds.length;
  const exampleCount = set.wordIds.filter((id) =>
    wordExampleById.get(id),
  ).length;
  return (
    <article className="word-set-card">
      <div className="set-card-top">
        <span className="set-icon">
          <BookOpen size={22} />
        </span>
        <span className="learning-pill">
          {completed ? (
            <>
              <Check size={13} /> Practiced
            </>
          ) : seen ? (
            "In progress"
          ) : (
            "Word set"
          )}
        </span>
      </div>
      <h3>{set.title}</h3>
      <p>{set.description}</p>
      <div className="word-preview" lang={set.language}>
        {set.wordIds.map((id) => (
          <span key={id}>{wordById.get(id)!.text}</span>
        ))}
      </div>
      <div className="set-card-footer">
        <span>
          {set.wordIds.length} words · {exampleCount} sentence{" "}
          {exampleCount === 1 ? "example" : "examples"}
        </span>
        <button
          className="learning-link"
          disabled={saving || !!state.active}
          onClick={() => onStart(set.id)}
          aria-label={`Study ${set.title}`}
        >
          Study set <ArrowRight size={17} />
        </button>
      </div>
    </article>
  );
}

export default function LearningHub(p: Props) {
  const [tab, setTab] = useState<"today" | "sets" | "words">(
    p.browse ? "sets" : "today",
  );
  useEffect(() => {
    setTab(p.browse ? "sets" : "today");
  }, [p.browse]);
  const [level, setLevel] = useState<"starting" | "some">(
    p.state.onboarding?.paths?.[p.language]
      ? p.state.onboarding.paths[p.language]!.readingSupport
        ? "starting"
        : "some"
      : (p.state.onboarding?.level ?? "starting"),
  );
  const [goal, setGoal] = useState<3 | 5 | 8>(
    p.state.onboarding?.dailyWords ?? 3,
  );
  const [search, setSearch] = useState("");
  const [onlyDue, setOnlyDue] = useState(false);
  const [expandedWord, setExpandedWord] = useState("");
  const [sentenceGraphWord, setSentenceGraphWord] = useState("");
  const startingPack = p.state.onboarding?.paths?.[p.language]?.packId;
  const due = dueWords(p.state, p.language, p.now);
  const recommended = recommendedSet(p.state, p.language, p.now);
  const today = dailyLearning(p.state, p.language, p.now);
  const preview =
    p.state.active ??
    (!today.complete || due.length > 0
      ? startDailyLesson(p.state, p.language, p.now, "preview").active
      : undefined);
  const ownSets = availableSets().filter((set) => set.language === p.language);
  const downloadedSets = ownSets.filter((set) => set.packId);
  const knownWords = availableWords().filter(
    (word) => word.language === p.language,
  );
  const canResume =
    !p.state.active ||
    p.state.active.steps.slice(p.state.active.index).every((step) => {
      const word = wordById.get(step.targetId);
      return !word || isWordAvailable(word);
    });
  const query = searchText(search, p.language);
  const visibleWords = knownWords.filter(
    (word) =>
      (!onlyDue || due.some((w) => w.id === word.id)) &&
      searchText(
        `${word.text} ${word.reading} ${word.meaning}`,
        p.language,
      ).includes(query),
  );
  return (
    <div className="learning-hub">
      {p.browse && (
        <nav className="learning-tabs" aria-label="Learning sections">
          {[
            ["sets", "Word sets"],
            ["words", "All words"],
          ].map(([id, label]) => (
            <button
              key={id}
              aria-current={tab === id ? "page" : undefined}
              onClick={() => setTab(id as typeof tab)}
            >
              {label}
              {id === "words" && <span>{knownWords.length}</span>}
            </button>
          ))}
        </nav>
      )}
      {p.browse && (
        <button className="button secondary" onClick={p.onAudio}>
          Audio library
        </button>
      )}
      <details className="learning-preferences">
        <summary>
          <SlidersHorizontal size={18} /> Learning preferences{" "}
          <ChevronDown size={17} />
        </summary>
        <div>
          <label>
            Sentence readings
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value as typeof level)}
            >
              <option value="starting">Show on reveal</option>
              <option value="some">Show only when requested</option>
            </select>
          </label>
          <label>
            Daily word goal
            <select
              value={goal}
              onChange={(e) => setGoal(Number(e.target.value) as typeof goal)}
            >
              {[3, 5, 8].map((n) => (
                <option value={n} key={n}>
                  Up to {n} words
                </option>
              ))}
            </select>
          </label>
          <button
            className="button secondary"
            disabled={p.saving}
            onClick={() => p.onSetup(level, goal)}
          >
            Save learning preferences
          </button>
        </div>
        <p className="learning-muted">
          {languageName(p.language)} starting set:{" "}
          {startingPack ? setById.get(startingPack)?.title : "Bundled starter"}.
          {p.language === "fr"
            ? " Readings use the International Phonetic Alphabet (IPA)."
            : " Reading support controls sentence hints, and your starting level chooses which new words come first."}{" "}
          Reviews keep their saved schedule.
        </p>
        <button
          className="learning-link"
          disabled={p.saving}
          onClick={p.onConfigure}
        >
          {p.language === "fr"
            ? "Choose a learning language"
            : "Change starting level or add a language"}
        </button>
      </details>
      {p.browse && p.state.active && (
        <div className="resume-notice">
          <span>
            <strong>You have a lesson in progress.</strong> Your place is saved,
            including any words due for review.
          </span>
          <button
            className="button secondary"
            disabled={p.saving}
            onClick={p.onResume}
          >
            Resume lesson <ArrowRight size={16} />
          </button>
          <button
            className="learning-link"
            disabled={p.saving}
            onClick={p.onEnd}
          >
            End session
          </button>
        </div>
      )}
      {tab === "today" && (
        <section
          className={`today-session${today.complete ? " daily-complete" : ""}`}
          aria-label="Today’s learning"
        >
          <div className="session-overview">
            {p.language === "ja" && (
              <button
                type="button"
                className="suzu-open"
                aria-haspopup="dialog"
                onClick={p.onMeetSuzu}
              >
                <img src={suzuIcon} width={120} height={128} alt="" />
                Meet Suzu
              </button>
            )}
            {today.complete && (
              <span className="learning-kicker">
                <Check size={18} /> TODAY’S GOAL REACHED
              </span>
            )}
            <h2>
              {p.state.active
                ? "Continue your session"
                : today.complete
                  ? "Daily goal complete."
                  : due.length
                    ? "Ready to review"
                    : recommended.title}
            </h2>
            <p>
              {today.practiced} of {today.goal} words practiced today
              {!today.complete && <> · {due.length} due for review</>}
            </p>
            {today.complete && (
              <p className="daily-completion-note">
                {due.length
                  ? "Your goal is done. You can revisit the words that are ready when you like."
                  : today.nextReviewAt && today.nextReviewAt - p.now < 3600000
                    ? `You’re done for today. Your next review is in ${Math.max(1, Math.ceil((today.nextReviewAt - p.now) / 60000))} minutes.`
                    : "You’re done for today. Come back tomorrow for a fresh start."}
              </p>
            )}
            {preview && (
              <>
                <div
                  className="session-preview"
                  lang={p.language}
                  aria-label="Words in your next session"
                >
                  {preview.steps
                    .slice(preview.index)
                    .map((step) => step.targetId)
                    .slice(0, p.state.onboarding?.dailyWords ?? 3)
                    .map((id) => (
                      <span key={id}>{wordById.get(id)?.text}</span>
                    ))}
                </div>
                <p className="session-flow">
                  Listen → Try saying it → Remember
                </p>
              </>
            )}
          </div>
          <div className="today-actions">
            {(p.state.active || !today.complete || due.length > 0) && (
              <button
                className="button primary"
                disabled={p.saving || !canResume}
                onClick={() =>
                  p.state.active ? p.onResume() : p.onStartToday()
                }
              >
                {p.state.active
                  ? "Continue your session"
                  : today.complete
                    ? `Review ${due.length} ${due.length === 1 ? "word" : "words"}`
                    : "Start today’s session"}
                <ArrowRight size={17} />
              </button>
            )}
            <button className="button secondary" onClick={p.onBrowse}>
              Browse words
            </button>
          </div>
        </section>
      )}
      {tab === "today" && downloadedSets.length > 0 && (
        <section aria-label="Downloaded sets">
          <div className="learning-section-heading">
            <h2>Downloaded sets</h2>
            <Layers3 size={26} />
          </div>
          <div className="word-set-grid">
            {downloadedSets.map((set) => (
              <SetCard key={set.id} set={set} {...p} />
            ))}
          </div>
        </section>
      )}
      {tab === "sets" && (
        <>
          <div className="learning-section-heading">
            <div>
              <h2>Word sets</h2>
            </div>
            <Layers3 size={26} />
          </div>
          <div className="word-set-grid">
            {ownSets.map((set) => (
              <SetCard key={set.id} set={set} {...p} />
            ))}
          </div>
        </>
      )}
      {tab === "words" && (
        <section className="word-collection">
          <div className="learning-section-heading">
            <div>
              <span className="learning-kicker">YOUR GROWING VOCABULARY</span>
              <h2>Vocabulary</h2>
            </div>
          </div>
          <div className="word-search">
            <label>
              <Search size={18} />
              <input
                aria-label="Search your words"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search words, readings, or meanings"
              />
            </label>
            <button
              aria-pressed={onlyDue}
              className="button secondary"
              onClick={() => setOnlyDue(!onlyDue)}
            >
              Due for review {due.length}
            </button>
          </div>
          {!visibleWords.length && (
            <div className="learning-empty">
              <BookOpen size={30} />
              <h3>
                {knownWords.length
                  ? "No matching words."
                  : "Your first words are waiting."}
              </h3>
              <p>
                {knownWords.length
                  ? "Try another search or show all words."
                  : "Start a session to build your collection of words and expressions."}
              </p>
            </div>
          )}
          {visibleWords.map((word) => {
            const memory = wordMemory(p.state.events, word.id);
            const example = [...expressionById.values()].find(
              (e) =>
                e.clipId === wordExampleById.get(word.id) &&
                e.wordIds.includes(word.id),
            );
            const examples = example ? [example] : [];
            return (
              <article key={word.id} className="collection-word">
                <button
                  className="collection-word-toggle"
                  aria-expanded={expandedWord === word.id}
                  onClick={() =>
                    setExpandedWord(expandedWord === word.id ? "" : word.id)
                  }
                >
                  <span lang={p.language}>
                    <strong>{word.text}</strong>
                    <small>{word.reading}</small>
                  </span>
                  <span>
                    {word.meaning}
                    {word.partOfSpeech && (
                      <small className="word-part">{word.partOfSpeech}</small>
                    )}
                  </span>
                  <span className="learning-pill">
                    {memory.seen && memory.due <= p.now
                      ? "Due for review"
                      : memory.recalled
                        ? "Recalled · self-check"
                        : memory.recognized
                          ? "Recognized"
                          : memory.seen
                            ? "Encountered"
                            : "New"}
                  </span>
                </button>
                {expandedWord === word.id && (
                  <div className="word-connections">
                    <button
                      className="icon-button collection-report"
                      aria-label={`Report an issue with ${word.text}`}
                      title="Report an issue with this word"
                      onClick={() => p.onReportWord(word.id)}
                    >
                      <Flag size={18} />
                    </button>
                    {wordAudioFor(word.id) && (
                      <button
                        className="button secondary"
                        onClick={() => {
                          setSentenceGraphWord("");
                          p.onWordListen(wordAudioFor(word.id)!.url, word.id);
                        }}
                      >
                        <Volume2 size={17} /> Listen to word
                      </button>
                    )}
                    {sentenceGraphWord !== word.id && (
                      <WordProsody word={word} />
                    )}
                    {!examples.length && (
                      <p className="example-unavailable">
                        A unique sentence example is not available for this word
                        yet.
                      </p>
                    )}
                    {examples.map((example) => {
                      const clip = p.clips.find(
                        (c) => c.id === example.clipId,
                      )!;
                      return (
                        <div key={example.id}>
                          <span lang={p.language}>{clip.text}</span>
                          <span>{clip.meaning}</span>
                          <button
                            className="icon-button"
                            aria-label={`Listen to ${clip.meaning}`}
                            onClick={() => {
                              setSentenceGraphWord(word.id);
                              p.onListen(example.clipId);
                            }}
                          >
                            <Volume2 size={18} />
                          </button>
                          {clip.url && (
                            <SentencePlayback
                              key={clip.id}
                              clip={clip}
                              range={p.range}
                              speed={p.speed}
                              onSpeed={p.onSpeed}
                              playing={p.playing === `lesson:${clip.id}`}
                              cursor={p.cursor}
                              disabled={p.saving}
                              onStop={p.onStop}
                              onSeek={p.onSeek}
                              graphOpen={sentenceGraphWord === word.id}
                              onShowGraph={() => setSentenceGraphWord(word.id)}
                              onPlay={(options) => {
                                setSentenceGraphWord(word.id);
                                p.onListen(clip.id, undefined, options);
                              }}
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}

export function LessonSummary({
  state,
  sessionId,
  onDone,
}: {
  state: LearningState;
  sessionId: string;
  onDone: () => void;
}) {
  const session = state.sessions.find((s) => s.id === sessionId);
  if (!session) return null;
  const set = setById.get(session.setId)!;
  const today = dailyLearning(state, set.language);
  const events = state.events.filter(
    (event) => event.sessionId === sessionId && event.outcome !== "skipped",
  );
  const checks = events.filter((e) =>
    ["recognition", "comprehension", "recall", "response"].includes(e.kind),
  );
  const needsWork = [
    ...new Set(
      checks
        .filter((e) => e.outcome === "again" || e.outcome === "supported")
        .map((e) => e.targetId),
    ),
  ];
  return (
    <section className="lesson-summary">
      {set.language === "ja" ? (
        <SuzuCheer />
      ) : (
        <span className="onboarding-icon">
          <Check size={32} />
        </span>
      )}
      <span className="learning-kicker">
        {today.complete ? "TODAY’S GOAL REACHED" : "SESSION COMPLETE"}
      </span>
      <h2>
        {today.complete ? "Daily goal complete." : "A little more familiar."}
      </h2>
      <p>
        {today.complete
          ? `You practiced ${today.practiced} words today. That’s enough for today — well done.`
          : `You practiced ${set.title.toLowerCase()}. Every little bit counts.`}
      </p>
      <div className="summary-checks">
        <div>
          <strong>
            {
              new Set(
                events
                  .filter((e) => e.targetType === "word")
                  .map((e) => canonicalWordId(e.targetId)),
              ).size
            }
          </strong>
          <span>words practiced</span>
        </div>
        <div>
          <strong>
            {checks.filter((e) => e.outcome === "correct").length}
          </strong>
          <span>words recalled</span>
        </div>
        <div>
          <strong>{needsWork.length}</strong>
          <span>words to revisit</span>
        </div>
      </div>
      {needsWork.length > 0 && (
        <p className="learning-muted">
          Saved for review:{" "}
          {needsWork
            .map(
              (id) => wordById.get(id)?.text ?? expressionById.get(id)?.usage,
            )
            .join(" · ")}
        </p>
      )}
      <button className="button primary" onClick={onDone}>
        Back to learning <ArrowRight size={18} />
      </button>
    </section>
  );
}
