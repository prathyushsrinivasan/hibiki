import {
  ArrowRight,
  CalendarDays,
  Download,
  Headphones,
  Bell,
  Star,
  BookOpen,
  Check,
  ChevronDown,
  Flag,
  Layers3,
  Search,
  SlidersHorizontal,
  Volume2,
} from "lucide-react";
import { lazy, useEffect, useState } from "react";
import { expressionById, wordById, setById } from "../curriculum";
import {
  isWordAvailable,
  canonicalWordId,
  installedPackIds,
} from "../optionalContent";
import { learningStages } from "../placement";
import Dialog from "./Dialog";
import type { LearningLanguage, WordSet } from "../curriculum";
import {
  dueWords,
  dailyLearning,
  hasPausedStarter,
  learningEvidence,
  learningSets,
  learningWords,
  weekPractice,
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
import { Books, Calico, CatArt, CatPortrait } from "./FestivalArt";
import FrenchCat from "./FrenchCat";
import { dailyCatPose, poseDescription } from "./catPoses";

const PackManager = lazy(() => import("./PackManager"));

type Props = {
  browse?: boolean;
  onBrowse: () => void;
  onMeetCat: () => void;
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
  onStart: (id: string, replace?: boolean) => void;
  onChangeLevel: (id: string) => void;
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
  now,
}: Pick<Props, "state" | "language" | "now">) {
  const evidence = learningEvidence(state, language);
  const days = weekPractice(state, language, now);
  const peak = Math.max(...days.map((day) => day.count));
  const best = peak > 0 ? days.findIndex((day) => day.count === peak) : -1;
  const due = dueWords(state, language, now).length;
  return (
    <section className="learning-evidence" aria-label="Learning evidence">
      <div className="scoreboard">
        <div className="review-ticket">
          <span>
            <strong>{evidence.encountered}</strong>Words reviewed
          </span>
          {language === "ja" ? (
            <CatArt
              pose={dailyCatPose(language, dailyLearning(state, language, now))}
            />
          ) : (
            <CatPortrait language={language} />
          )}
        </div>
        <div className="score-stat">
          <span>
            <strong data-large={evidence.sessions >= 1000 || undefined}>
              {evidence.sessions}
            </strong>
            Sessions
          </span>
          <CalendarDays />
        </div>
        <div className="score-stat">
          <span>
            <strong data-large={due >= 1000 || undefined}>{due}</strong>Due
          </span>
          <Bell />
        </div>
      </div>
      <div className="week">
        <h2>This week</h2>
        <ol aria-label="Words practiced each day">
          {days.map(({ date, count }, index) => {
            const day = date.toLocaleDateString("en", { weekday: "long" });
            return (
              <li
                key={day}
                aria-current={
                  date.toDateString() === new Date(now).toDateString()
                    ? "date"
                    : undefined
                }
                title={day + " · " + count + " words"}
              >
                <span className="sr-only">
                  {day}, {count} words practiced
                </span>
                <div
                  aria-hidden="true"
                  className="day-bar"
                  style={{
                    height:
                      (count ? Math.max(10, (count / peak) * 76) : 0) + "%",
                  }}
                >
                  {index === best && <Star fill="var(--yellow)" />}
                  {count > 0 && <b>{count}</b>}
                </div>
                <span aria-hidden="true">{day[0]}</span>
              </li>
            );
          })}
        </ol>
        {!peak && <p>Practice a word to start your week.</p>}
      </div>
    </section>
  );
}

export function RecentSessions({
  state,
  language,
}: Pick<Props, "state" | "language">) {
  const sessions = state.sessions
    .filter((session) => session.setId.startsWith(language + "-"))
    .slice(-5)
    .reverse();
  if (!sessions.length) return null;
  return (
    <details className="recent-sessions">
      <summary>Recent sessions</summary>
      <ul>
        {sessions.map((session) => (
          <li key={session.id}>
            <span>{setById.get(session.setId)?.title}</span>
            <time dateTime={new Date(session.finishedAt).toISOString()}>
              {new Date(session.finishedAt).toLocaleDateString()}
            </time>
          </li>
        ))}
      </ul>
    </details>
  );
}

const previewLimit = 3;

function SetCard({
  set,
  state,
  saving,
  onStart,
}: { set: WordSet } & Pick<Props, "state" | "saving" | "onStart">) {
  const [expanded, setExpanded] = useState(false);
  const remaining = set.wordIds.length - previewLimit;
  const toggleLabel = expanded ? "Show fewer" : `+${remaining} more`;
  const wordChip = (id: string) => (
    <span key={id}>{wordById.get(id)!.text}</span>
  );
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
      <h3>
        <button
          className="set-title"
          disabled={saving}
          onClick={() => onStart(set.id)}
        >
          {set.title} <ArrowRight size={20} />
        </button>
      </h3>
      <p>{set.description}</p>
      <div className="word-preview" lang={set.language}>
        {set.wordIds.slice(0, previewLimit).map(wordChip)}
        {remaining > 0 && (
          <button
            className="learning-link"
            lang="en"
            aria-expanded={expanded}
            aria-label={`${toggleLabel} in ${set.title}`}
            onClick={() => setExpanded(!expanded)}
          >
            {toggleLabel}
          </button>
        )}
        {expanded && (
          <div className="word-preview-extra">
            {set.wordIds.slice(previewLimit).map(wordChip)}
          </div>
        )}
      </div>
      <div className="set-card-footer">
        <span>
          {set.wordIds.length} words · {exampleCount} sentence{" "}
          {exampleCount === 1 ? "recording" : "recordings"}
        </span>
        <button
          className="learning-link"
          disabled={saving}
          onClick={() => onStart(set.id)}
          aria-label={`Study ${set.title}`}
        >
          Study set <ArrowRight size={17} />
        </button>
      </div>
    </article>
  );
}

type Choice = { kind: "level" | "set"; id: string };

function StudyChoice({
  choice,
  currentLevel,
  language,
  state,
  saving,
  onClose,
  onConfirm,
}: Pick<Props, "language" | "state" | "saving"> & {
  choice: Choice;
  currentLevel: string;
  onClose: () => void;
  onConfirm: (id: string) => void;
}) {
  const [selected, setSelected] = useState(choice.id);
  const changingLevel = choice.kind === "level";
  const title = setById.get(selected)?.title;
  const ready = (id: string) =>
    id === `${language}-beginner-1` || installedPackIds.has(id);
  const changed = !changingLevel || selected !== currentLevel;
  return (
    <Dialog className="study-choice" busy={saving} onClose={onClose}>
      <h2 id="modal-title">
        {changingLevel
          ? `Change ${languageName(language)} level`
          : `Study ${title}?`}
      </h2>
      {changingLevel && (
        <>
          <p>Choose where new words start. Due reviews still come first.</p>
          <div className="level-options">
            {learningStages.map(([stage, label]) => {
              const id = `${language}-${stage}`;
              return (
                <button
                  key={id}
                  aria-pressed={selected === id}
                  disabled={saving}
                  onClick={() => setSelected(id)}
                >
                  <strong>{label}</strong>
                  <span>
                    {id === currentLevel
                      ? "Current level"
                      : ready(id)
                        ? "Ready offline"
                        : "Download needed"}
                  </span>
                </button>
              );
            })}
          </div>
        </>
      )}
      {changingLevel && !ready(selected) ? (
        <PackManager
          key={selected}
          language={language}
          state={state}
          disabled={saving}
          onlyPackId={selected}
        />
      ) : (
        changed && (
          <>
            {state.active && (
              <p>
                Switching ends your current lesson in{" "}
                <strong>{setById.get(state.active.setId)?.title}</strong>. Your
                ratings and recordings stay saved.
              </p>
            )}
            <button
              className="button primary"
              disabled={saving}
              onClick={() => onConfirm(selected)}
            >
              {changingLevel ? `Use ${title}` : "Switch and study"}{" "}
              <ArrowRight size={18} />
            </button>
          </>
        )
      )}
      <button className="learning-link" disabled={saving} onClick={onClose}>
        {changed ? "Cancel" : "Done"}
      </button>
    </Dialog>
  );
}

export default function LearningHub(p: Props) {
  const catLabel =
    p.language === "fr" ? "Meet the French cat" : "Meet the festival cat";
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
  const currentLevel = startingPack ?? `${p.language}-beginner-1`;
  const [choice, setChoice] = useState<Choice | null>(null);
  const levelControl = p.state.onboarding && (
    <button
      className="level-control"
      aria-haspopup="dialog"
      disabled={p.saving}
      onClick={() => {
        p.onStop();
        setChoice({ kind: "level", id: currentLevel });
      }}
    >
      <strong>{setById.get(currentLevel)?.title}</strong>
      <span>
        Change level <ChevronDown size={18} />
      </span>
    </button>
  );
  const pausedStarter = hasPausedStarter(p.state, p.language);
  const due = dueWords(p.state, p.language, p.now);
  const today = dailyLearning(p.state, p.language, p.now);
  const pose =
    p.language === "zh" ? undefined : dailyCatPose(p.language, today);
  const preview =
    p.state.active ??
    (!today.complete || due.length > 0
      ? startDailyLesson(p.state, p.language, p.now, "preview").active
      : undefined);
  const upcoming =
    preview?.steps
      .slice(preview.index, preview.index + 3)
      .map(({ targetId }) => wordById.get(targetId))
      .filter((word) => word !== undefined) ?? [];
  const previewLength = upcoming.reduce(
    (total, word) => total + Array.from(word.text).length,
    0,
  );
  const ownSets = learningSets(p.state, p.language);
  const downloadedSets = ownSets.filter((set) => set.packId);
  const knownWords = learningWords(p.state, p.language);
  const canResume =
    !p.state.active ||
    p.state.active.steps.slice(p.state.active.index).every((step) => {
      const word = wordById.get(step.targetId);
      return !word || isWordAvailable(word);
    });
  function study(id: string) {
    const session = p.state.active;
    if (!session) return p.onStart(id);
    if (
      session.setId === id &&
      canResume &&
      session.steps
        .slice(session.index)
        .every(({ targetId }) => setById.get(id)?.wordIds.includes(targetId))
    )
      return p.onResume();
    p.onStop();
    setChoice({ kind: "set", id });
  }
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
      {(p.browse || pausedStarter) && levelControl}
      {choice && (
        <StudyChoice
          choice={choice}
          currentLevel={currentLevel}
          language={p.language}
          state={p.state}
          saving={p.saving}
          onClose={() => setChoice(null)}
          onConfirm={(id) => {
            if (choice.kind === "level") p.onChangeLevel(id);
            else p.onStart(id, true);
            setChoice(null);
          }}
        />
      )}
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
        <div className="word-tools">
          <button className="button secondary" onClick={p.onAudio}>
            <Headphones size={18} />
            Audio library
          </button>
          <button
            className="button secondary"
            onClick={() => {
              const details =
                document.querySelector<HTMLDetailsElement>(
                  "#downloads details",
                );
              if (details) {
                details.open = true;
                details
                  .querySelector("summary")
                  ?.focus({ preventScroll: true });
                details.scrollIntoView({ block: "start" });
              }
            }}
          >
            <Download size={18} />
            Word packs
          </button>
        </div>
      )}
      {(p.browse || pausedStarter) && p.state.active && (
        <div className="resume-notice">
          {pausedStarter ? (
            <span>
              <strong>Your Beginner 1 lesson is paused.</strong> Finish it or
              end the session to start {setById.get(startingPack!)?.title}. Your
              ratings are saved.
            </span>
          ) : (
            <span>
              <strong>You have a lesson in progress.</strong> Your place is
              saved, including any words due for review.
            </span>
          )}
          <button
            className="button secondary"
            disabled={p.saving || !canResume}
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
      {tab === "today" && !pausedStarter && (
        <section
          className={`today-session${today.complete ? " daily-complete" : ""}`}
          aria-label="Today’s learning"
        >
          {levelControl}
          <div className="session-overview">
            <div className="daily-goal">
              <h2>
                {today.complete ? "Daily goal complete." : "Let’s practice!"}
              </h2>
              <p>
                {today.practiced} of {today.goal} words
                <span className="sr-only"> practiced today</span>
              </p>
              <div className="goal-stars" aria-hidden="true">
                {Array.from({ length: today.goal }, (_, i) => (
                  <Star
                    key={i}
                    fill={i < today.practiced ? "var(--blue)" : "white"}
                  />
                ))}
              </div>
            </div>
            {!pose ? (
              <Calico />
            ) : (
              <button
                type="button"
                className="cat-open"
                aria-label={catLabel}
                aria-description={poseDescription[pose]}
                title={catLabel}
                aria-haspopup="dialog"
                onClick={p.onMeetCat}
              >
                <CatArt pose={pose} />
              </button>
            )}
          </div>
          {!preview && !today.complete && startingPack ? (
            <PackManager
              language={p.language}
              state={p.state}
              disabled={p.saving}
              onlyPackId={startingPack}
            />
          ) : (
            <div className="next-stack">
              <div className="next-card">
                <div className="next-heading">
                  <strong>{preview ? "Up next" : "All caught up!"}</strong>
                  <span>{due.length} due</span>
                </div>
                {preview && (
                  <div
                    className="session-preview"
                    data-size={
                      previewLength <= 7
                        ? "short"
                        : previewLength > 10
                          ? "long"
                          : "medium"
                    }
                    lang={p.language}
                    aria-label="Words in your next session"
                  >
                    {upcoming.map((word) => (
                      <span key={word.id}>{word.text}</span>
                    ))}
                  </div>
                )}
                {today.complete && !preview && (
                  <p className="daily-completion-note">
                    {today.nextReviewAt && today.nextReviewAt - p.now < 3600000
                      ? `Your next review is in ${Math.max(1, Math.ceil((today.nextReviewAt - p.now) / 60000))} minutes.`
                      : "Come back tomorrow for a fresh start."}
                  </p>
                )}
                {preview && (
                  <button
                    className="button primary"
                    disabled={p.saving || !canResume}
                    onClick={() =>
                      p.state.active ? p.onResume() : p.onStartToday()
                    }
                  >
                    {p.state.active ? (
                      <>
                        Continue<span className="sr-only"> your session</span>
                      </>
                    ) : today.complete ? (
                      `Review ${due.length} ${due.length === 1 ? "word" : "words"}`
                    ) : (
                      <>
                        Start<span className="sr-only"> today’s session</span>
                      </>
                    )}
                    <ArrowRight />
                  </button>
                )}
              </div>
            </div>
          )}
          <button className="browse-link" onClick={p.onBrowse}>
            <Books /> Browse words <ArrowRight />
          </button>
        </section>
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
          {startingPack ? setById.get(startingPack)?.title : "Beginner 1"}.{" "}
          Reading support controls sentence hints. Only Beginner 1 includes the
          bundled starter. Other levels start with the selected pack.
          {p.language === "fr" &&
            " French sound guides use English spelling as a rough guide."}{" "}
          Reviews keep their saved schedule.
        </p>
        <button
          className="learning-link"
          disabled={p.saving}
          onClick={p.onConfigure}
        >
          Change starting level or add a language
        </button>
      </details>

      {tab === "today" && downloadedSets.length > 0 && (
        <section aria-label="Downloaded sets">
          <div className="learning-section-heading">
            <h2>Downloaded sets</h2>
            <Layers3 size={26} />
          </div>
          <div className="word-set-grid">
            {downloadedSets.map((set) => (
              <SetCard key={set.id} set={set} {...p} onStart={study} />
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
          {!ownSets.length && (
            <p>Choose a word pack below to start studying.</p>
          )}
          <div className="word-set-grid">
            {ownSets.map((set) => (
              <SetCard key={set.id} set={set} {...p} onStart={study} />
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
                  : "Choose a word pack below to start studying."}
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
      {p.browse && (
        <div id="downloads">
          <PackManager
            language={p.language}
            state={p.state}
            disabled={p.saving}
            onStudy={study}
          />
        </div>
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
      {set.language !== "zh" ? (
        <div className="cat-cheer">
          {set.language === "fr" ? (
            <FrenchCat pose="thanks" />
          ) : (
            <CatArt pose={dailyCatPose("ja", today)} />
          )}
        </div>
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
