import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  Headphones,
  Layers3,
  Search,
  Sprout,
  SlidersHorizontal,
  Volume2,
} from "lucide-react";
import { useEffect, useState } from "react";
import {
  expressions,
  expressionById,
  wordById,
  wordSets,
  words,
} from "../curriculum";
import type { LearningLanguage, WordSet } from "../curriculum";
import {
  dueWords,
  learningEvidence,
  recommendedSet,
  startLesson,
  wordMemory,
} from "../learning";
import type { LearningState } from "../learning";
import type { Clip } from "../storage";
import WordProsody from "./WordProsody";
import NativePitchContour from "./NativePitchContour";
import type { VoiceRange } from "../analysisClient";
import wordAudio from "../word-audio.json";
import { wordExampleById } from "../wordExamples";
const isolatedById: Record<string, { url: string }> = wordAudio;

type Props = {
  browse?: boolean;
  onBrowse: () => void;
  onAudio: () => void;
  state: LearningState;
  language: LearningLanguage;
  saving: boolean;
  clips: Clip[];
  playing: string;
  cursor: number;
  range: VoiceRange;
  onStart: (id: string, reviewOnly?: boolean) => void;
  onResume: () => void;
  onEnd: () => void;
  onSetup: (level: "starting" | "some", dailyWords: 3 | 5 | 8) => void;
  onListen: (clipId: string, done?: () => void) => void;
  onWordListen: (url: string, id: string) => void;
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
                  <span>
                    {wordSets.find((set) => set.id === session.setId)?.title}
                  </span>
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
    p.state.onboarding?.level ?? "starting",
  );
  const [goal, setGoal] = useState<3 | 5 | 8>(
    p.state.onboarding?.dailyWords ?? 3,
  );
  const [search, setSearch] = useState("");
  const [onlyDue, setOnlyDue] = useState(false);
  const [expandedWord, setExpandedWord] = useState("");
  const [sentenceGraphWord, setSentenceGraphWord] = useState("");
  const due = dueWords(p.state, p.language, p.now);
  const recommended = recommendedSet(p.state, p.language, p.now);
  const preview =
    p.state.active ??
    startLesson(p.state, recommended.id, p.now, "preview", due.length > 0)
      .active!;
  const ownSets = wordSets.filter((set) => set.language === p.language);
  const knownWords = words.filter((word) => word.language === p.language);
  const visibleWords = knownWords.filter(
    (word) =>
      (!onlyDue || due.some((w) => w.id === word.id)) &&
      `${word.text} ${word.reading} ${word.meaning}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  if (!p.state.onboarding && !p.browse)
    return (
      <section className="learning-onboarding">
        <span className="onboarding-icon">
          <Sprout size={32} />
        </span>
        <span className="learning-kicker">MAKE YOURSELF AT HOME</span>
        <h2>Learn with real voices.</h2>
        <p>
          Learn common words, hear them in useful expressions, then try them in
          everyday situations.
        </p>
        <fieldset>
          <legend>How familiar does the language feel?</legend>
          <div className="setup-options">
            <button
              aria-pressed={level === "starting"}
              onClick={() => setLevel("starting")}
            >
              <Sprout size={21} />
              <strong>I’m starting out</strong>
              <span>
                Listen first, then show the sentence with its reading.
              </span>
            </button>
            <button
              aria-pressed={level === "some"}
              onClick={() => setLevel("some")}
            >
              <Headphones size={21} />
              <strong>I know a little</strong>
              <span>
                Listen first, then reveal the sentence. Readings stay hidden
                until you ask.
              </span>
            </button>
          </div>
        </fieldset>
        <fieldset>
          <legend>Your daily word goal</legend>
          <div className="goal-options">
            {([3, 5, 8] as const).map((n) => (
              <button
                key={n}
                aria-pressed={goal === n}
                onClick={() => setGoal(n)}
              >
                {n} words{n === 3 && <small>A gentle start</small>}
              </button>
            ))}
          </div>
          <small>Each session works toward this goal at your own pace.</small>
        </fieldset>
        <button
          className="button primary"
          disabled={p.saving}
          onClick={() => p.onSetup(level, goal)}
        >
          {p.saving ? "Saving…" : "Start learning"}
          <ArrowRight size={18} />
        </button>
        <p className="learning-muted">
          Your progress stays on this device. Speaking practice is optional.
        </p>
      </section>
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
            Starting point
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value as typeof level)}
            >
              <option value="starting">I’m starting out</option>
              <option value="some">I know a little</option>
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
          Both starting points begin with listening. Starting out shows the
          reading when you reveal a sentence; I know a little keeps it hidden
          until you ask. Neither changes your saved progress or word order.
        </p>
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
        <section className="today-session" aria-label="Today’s learning">
          <div>
            <h2>
              {p.state.active
                ? "Continue your session"
                : due.length
                  ? "Ready to review"
                  : recommended.title}
            </h2>
            <p>
              {
                new Set(
                  p.state.events
                    .filter(
                      (e) =>
                        e.targetType === "word" &&
                        e.outcome !== "skipped" &&
                        e.setId.startsWith(p.language + "-") &&
                        new Date(e.date).toDateString() ===
                          new Date(p.now).toDateString(),
                    )
                    .map((e) => e.targetId),
                ).size
              }{" "}
              of {p.state.onboarding?.dailyWords ?? 3} words today ·{" "}
              {due.length} due for review
            </p>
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
              Listen → Reveal → Try saying it → Remember
            </p>
          </div>
          <div className="today-actions">
            <button
              className="button primary"
              disabled={p.saving}
              onClick={() =>
                p.state.active
                  ? p.onResume()
                  : p.onStart(recommended.id, due.length > 0)
              }
            >
              {p.state.active
                ? "Continue your session"
                : "Start today’s session"}
              <ArrowRight size={17} />
            </button>
            <button className="button secondary" onClick={p.onBrowse}>
              Browse words
            </button>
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
            const example = expressions.find(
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
                    {isolatedById[word.id] && (
                      <button
                        className="button secondary"
                        onClick={() => {
                          setSentenceGraphWord("");
                          p.onWordListen(isolatedById[word.id].url, word.id);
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
                          {sentenceGraphWord === word.id && clip.url && (
                            <NativePitchContour
                              url={clip.url}
                              range={p.range}
                              cursor={
                                p.playing === `lesson:${clip.id}` ? p.cursor : 0
                              }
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
  const set = wordSets.find((s) => s.id === session.setId)!;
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
      <span className="onboarding-icon">
        <Check size={32} />
      </span>
      <span className="learning-kicker">SESSION COMPLETE</span>
      <h2>A little more familiar.</h2>
      <p>
        You practiced {set.title.toLowerCase()}. Your saved checks will help
        choose what to revisit.
      </p>
      <div className="summary-checks">
        <div>
          <strong>
            {
              new Set(
                events
                  .filter((e) => e.targetType === "word")
                  .map((e) => e.targetId),
              ).size
            }
          </strong>
          <span>words encountered</span>
        </div>
        <div>
          <strong>
            {checks.filter((e) => e.outcome === "correct").length}
          </strong>
          <span>words recalled</span>
        </div>
        <div>
          <strong>{needsWork.length}</strong>
          <span>targets to revisit</span>
        </div>
      </div>
      {needsWork.length > 0 && (
        <p className="learning-muted">
          We’ll bring these back:{" "}
          {needsWork
            .map(
              (id) => wordById.get(id)?.text ?? expressionById.get(id)?.usage,
            )
            .join(" · ")}
        </p>
      )}
      <p className="learning-muted">
        Your ratings schedule the words. Audio comparisons estimate delivery;
        they do not grade the meaning of your speech.
      </p>
      <button className="button primary" onClick={onDone}>
        Back to learning <ArrowRight size={18} />
      </button>
    </section>
  );
}
