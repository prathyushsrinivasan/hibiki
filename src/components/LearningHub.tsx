import {
  ArrowRight,
  BookOpen,
  Check,
  Clock3,
  Headphones,
  Layers3,
  RefreshCw,
  Search,
  Sparkles,
  Sprout,
  Volume2,
} from "lucide-react";
import { useState } from "react";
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
  wordMemory,
} from "../learning";
import type { LearningState } from "../learning";
import type { Clip } from "../storage";
import WordProsody from "./WordProsody";
import wordAudio from "../word-audio.json";
const isolatedById: Record<string, { url: string }> = wordAudio;

type Props = {
  state: LearningState;
  language: LearningLanguage;
  saving: boolean;
  clips: Clip[];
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
      <div className="learning-section-heading">
        <div>
          <span className="learning-kicker">EVIDENCE OF LEARNING</span>
          <h2>More than a practice score.</h2>
        </div>
        <Sprout size={25} />
      </div>
      <div className="evidence-grid">
        {[
          [
            evidence.encountered,
            "Words encountered",
            "Words reviewed on cards",
          ],
          [evidence.recalled, "Words recalled", "Your flashcard self-checks"],
          [
            new Set(
              state.events
                .filter(
                  (event) =>
                    event.kind === "imitation" &&
                    event.source === "recording" &&
                    event.outcome === "practiced" &&
                    event.setId.startsWith(language + "-"),
                )
                .map((event) => event.targetId),
            ).size,
            "Sentences repeated",
            "Saved audio comparisons",
          ],
          [
            evidence.sessions,
            "Sessions completed",
            "Small, consistent practice",
          ],
        ].map(([count, label, note]) => (
          <div key={label}>
            <strong>{count}</strong>
            <span>{label}</span>
            <small>{note}</small>
          </div>
        ))}
      </div>
      <p className="learning-muted">
        Card ratings track your own recall. Recorded sentence comparisons
        describe pitch and pace; they do not establish word accuracy or
        comprehension.
      </p>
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
  const completed = state.sessions.some((session) => session.setId === set.id);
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
            "Starter set"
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
          {set.wordIds.length} words · {set.expressionIds.length} expressions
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
  const [tab, setTab] = useState<"today" | "sets" | "words">("today");
  const [level, setLevel] = useState<"starting" | "some">(
    p.state.onboarding?.level ?? "starting",
  );
  const [goal, setGoal] = useState<3 | 5 | 8>(
    p.state.onboarding?.dailyWords ?? 3,
  );
  const [search, setSearch] = useState("");
  const [onlyDue, setOnlyDue] = useState(false);
  const [expandedWord, setExpandedWord] = useState("");
  const due = dueWords(p.state, p.language, p.now);
  const recommended = recommendedSet(p.state, p.language, p.now);
  const evidence = learningEvidence(p.state, p.language);
  const ownSets = wordSets.filter((set) => set.language === p.language);
  const knownWords = words.filter(
    (word) =>
      word.language === p.language && wordMemory(p.state.events, word.id).seen,
  );
  const visibleWords = knownWords.filter(
    (word) =>
      (!onlyDue || due.some((w) => w.id === word.id)) &&
      `${word.text} ${word.reading} ${word.meaning}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  if (!p.state.onboarding)
    return (
      <section className="learning-onboarding">
        <span className="onboarding-icon">
          <Sprout size={32} />
        </span>
        <span className="learning-kicker">MAKE YOURSELF AT HOME</span>
        <h2>
          A few words today.
          <br />
          More possibilities tomorrow.
        </h2>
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
              <span>Show readings and meaning support.</span>
            </button>
            <button
              aria-pressed={level === "some"}
              onClick={() => setLevel("some")}
            >
              <Headphones size={21} />
              <strong>I know a little</strong>
              <span>Let me listen before revealing help.</span>
            </button>
          </div>
        </fieldset>
        <fieldset>
          <legend>
            How many words would you like to focus on per session?
          </legend>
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
          <small>
            Sessions use up to this many words, depending on the set.
          </small>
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
      <nav className="learning-tabs" aria-label="Learning sections">
        {[
          ["today", "Today"],
          ["sets", "Word sets"],
          ["words", "My words"],
        ].map(([id, label]) => (
          <button
            key={id}
            aria-current={tab === id ? "page" : undefined}
            onClick={() => setTab(id as typeof tab)}
          >
            {label}
            {id === "words" && <span>{evidence.encountered}</span>}
          </button>
        ))}
      </nav>
      <details className="learning-preferences">
        <summary>Learning preferences</summary>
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
            Words per session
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
          Word limits apply to your next session. Starter sets may contain fewer
          words.
        </p>
      </details>
      {p.state.active && (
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
        <>
          <section className="learning-hero">
            <div className="hero-copy">
              <span className="learning-kicker">
                <Sparkles size={15} /> YOUR NEXT SMALL STEP
              </span>
              <h2>
                Words you’ll meet.
                <br />
                Language you’ll use.
              </h2>
              <p>
                {recommended.subtitle}. Hear common words come to life, one
                useful situation at a time.
              </p>
              <button
                className="button"
                disabled={p.saving}
                onClick={() =>
                  p.state.active ? p.onResume() : p.onStart(recommended.id)
                }
              >
                {p.state.active
                  ? "Continue your session"
                  : "Start today’s session"}
                <ArrowRight size={18} />
              </button>
              <span className="hero-session-note">
                <Clock3 size={14} /> Go at your own pace · Audio included
                offline
              </span>
            </div>
            <div className="hero-word-stack" aria-hidden="true">
              <span className="hero-card-label">FROM A WORD</span>
              <div className="hero-word" lang={p.language}>
                {wordById.get(recommended.wordIds[0])!.text}
                <small>{wordById.get(recommended.wordIds[0])!.meaning}</small>
              </div>
              <ArrowRight size={22} />
              <span className="hero-card-label">TO A REAL MOMENT</span>
              <p>{recommended.title}</p>
              <div className="hero-dots">
                <i />
                <i />
                <i />
              </div>
            </div>
          </section>
          <div className="learning-stats">
            <div>
              <strong>{evidence.encountered}</strong>
              <span>words encountered</span>
            </div>
            <div>
              <strong>{due.length}</strong>
              <span>ready to review</span>
            </div>
            <div>
              <strong>{evidence.sessions}</strong>
              <span>sessions completed</span>
            </div>
          </div>
          {due.length > 0 && (
            <section className="review-callout">
              <span className="set-icon">
                <RefreshCw size={22} />
              </span>
              <div>
                <h3>Bring a few words back.</h3>
                <p>
                  {due.length} familiar{" "}
                  {due.length === 1 ? "word is" : "words are"} ready for another
                  encounter.
                </p>
              </div>
              <button
                className="button secondary"
                disabled={p.saving || !!p.state.active}
                onClick={() => p.onStart(recommended.id, true)}
              >
                Review words
              </button>
            </section>
          )}
          <div className="learning-section-heading">
            <div>
              <span className="learning-kicker">YOUR LEARNING PATH</span>
              <h2>Small sets. Useful connections.</h2>
            </div>
            <button className="learning-link" onClick={() => setTab("sets")}>
              All word sets <ArrowRight size={17} />
            </button>
          </div>
          <div className="word-set-grid">
            {ownSets.slice(0, 2).map((set) => (
              <SetCard key={set.id} set={set} {...p} />
            ))}
          </div>
          <section className="learning-path" aria-label="How a session works">
            {[
              ["01", "Word audio", "Hear the word on its own"],
              ["02", "Native sentence", "Hear it in context"],
              ["03", "Repeat", "Compare pitch and pace"],
              ["04", "Reveal & rate", "Meaning, then your recall"],
            ].map(([n, title, note]) => (
              <div key={n}>
                <span>{n}</span>
                <strong>{title}</strong>
                <p>{note}</p>
              </div>
            ))}
          </section>
        </>
      )}
      {tab === "sets" && (
        <>
          <div className="learning-section-heading">
            <div>
              <span className="learning-kicker">COMMON WORDS IN CONTEXT</span>
              <h2>Choose a small place to begin.</h2>
              <p className="learning-muted">
                A curated starter selection of common-use words and chunks. More
                situations will grow from the same words.
              </p>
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
              <h2>Familiar words, new connections.</h2>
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
            const examples = expressions.filter((e) =>
              e.wordIds.includes(word.id),
            );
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
                  <span>{word.meaning}</span>
                  <span className="learning-pill">
                    {memory.due <= p.now
                      ? "Due for review"
                      : memory.recalled
                        ? "Recalled · self-check"
                        : memory.recognized
                          ? "Recognized"
                          : "Encountered"}
                  </span>
                </button>
                {expandedWord === word.id && (
                  <div className="word-connections">
                    <button
                      className="button secondary"
                      onClick={() =>
                        p.onWordListen(isolatedById[word.id].url, word.id)
                      }
                    >
                      <Volume2 size={17} /> Listen to word
                    </button>
                    <WordProsody word={word} />
                    <p>
                      Meet this word in {examples.length}{" "}
                      {examples.length === 1 ? "expression" : "expressions"}:
                    </p>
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
                            onClick={() => p.onListen(example.clipId)}
                          >
                            <Volume2 size={18} />
                          </button>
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
