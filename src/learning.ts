import {
  isLanguage,
  languages as supportedLanguages,
  legacyLanguages,
} from "./languages.ts";
import {
  expressionById,
  setById,
  wordById,
  availableWords,
  availableSets,
} from "./curriculum.ts";
import {
  canonicalWordId,
  isSetAvailable,
  isWordAvailable,
} from "./optionalContent.ts";
import type { LearningLanguage, WordSet } from "./curriculum.ts";
import { learningStages } from "./placement.ts";
import type { LearningPath } from "./placement.ts";

export type EvidenceKind =
  | "exposure"
  | "recognition"
  | "comprehension"
  | "recall"
  | "response"
  | "imitation";
export type Outcome =
  | "correct"
  | "again"
  | "supported"
  | "practiced"
  | "skipped";
export type LearningEvent = {
  id: string;
  sessionId: string;
  setId: string;
  targetId: string;
  targetType: "word" | "expression";
  kind: EvidenceKind;
  outcome: Outcome;
  source: "choice" | "self" | "lesson" | "recording";
  date: number;
  rating?: "again" | "hard" | "good" | "easy";
};
export type LessonStep = {
  kind:
    | "card"
    | "word"
    | "recognize"
    | "expression"
    | "context"
    | "imitate"
    | "word-recall"
    | "recall"
    | "respond";
  targetId: string;
  review?: boolean;
};
export type LearningSession = {
  id: string;
  setId: string;
  startedAt: number;
  index: number;
  steps: LessonStep[];
};
export type LearningState = {
  id: "profile";
  version: 1 | 2;
  revision: number;
  onboarding?: {
    level: "starting" | "some";
    dailyWords: 3 | 5 | 8;
    languages?: LearningLanguage[];
    paths?: Partial<Record<LearningLanguage, LearningPath>>;
  };
  events: LearningEvent[];
  sessions: { id: string; setId: string; finishedAt: number }[];
  active?: LearningSession;
  paused?: Partial<Record<LearningLanguage, LearningSession>>;
};
export const emptyLearning = (): LearningState => ({
  id: "profile",
  version: 2,
  revision: 0,
  events: [],
  sessions: [],
});
const DAY = 86400000;
const successful = (event: LearningEvent) => event.outcome === "correct";

export function activeSession(
  state: LearningState,
  language: LearningLanguage,
) {
  return state.active && setById.get(state.active.setId)?.language === language
    ? state.active
    : state.paused?.[language];
}

export function activateSession(
  state: LearningState,
  language: LearningLanguage,
): LearningState {
  if (state.active && setById.get(state.active.setId)!.language === language)
    return state;
  const paused = { ...state.paused };
  if (state.active)
    paused[setById.get(state.active.setId)!.language] = state.active;
  const active = paused[language];
  delete paused[language];
  return { ...state, active, paused };
}

export function endLesson(
  state: LearningState,
  language: LearningLanguage,
): LearningState {
  const current = activateSession(state, language);
  return { ...current, active: undefined };
}

export function wordMemory(events: LearningEvent[], wordId: string) {
  const retrievals = events
    .filter(
      (e) =>
        e.targetType === "word" &&
        canonicalWordId(e.targetId) === canonicalWordId(wordId) &&
        ["recognition", "recall"].includes(e.kind) &&
        e.outcome !== "skipped",
    )
    .sort((a, b) => a.date - b.date);
  let streak = 0,
    due = 0,
    lastAdvance = -Infinity;
  for (const event of retrievals) {
    if (event.rating === "hard") {
      streak = Math.max(1, streak - 1);
      due = event.date + DAY;
      lastAdvance = event.date;
    } else if (!successful(event)) {
      streak = 0;
      due = event.date + 10 * 60000;
      lastAdvance = -Infinity;
    } else if (event.date - lastAdvance >= DAY) {
      streak += event.rating === "easy" ? 2 : 1;
      due = event.date + [1, 3, 7, 14, 30][Math.min(streak - 1, 4)] * DAY;
      lastAdvance = event.date;
    }
  }
  return {
    due,
    streak,
    seen: events.some(
      (e) =>
        e.targetType === "word" &&
        canonicalWordId(e.targetId) === canonicalWordId(wordId) &&
        e.outcome !== "skipped",
    ),
    recognized: retrievals.some(
      (e) => e.kind === "recognition" && successful(e),
    ),
    recalled: retrievals.some((e) => e.kind === "recall" && successful(e)),
  };
}

// Profiles saved before placement have the same offline start as Beginner 1.
function includesStarter(state: LearningState, language: LearningLanguage) {
  const pack = state.onboarding?.paths?.[language]?.packId;
  return !pack || pack === `${language}-beginner-1`;
}

export function hasPausedStarter(
  state: LearningState,
  language: LearningLanguage,
) {
  const session = activeSession(state, language);
  return (
    !!session &&
    !includesStarter(state, language) &&
    !setById.get(session.setId)?.packId
  );
}

export function learningWords(
  state: LearningState,
  language: LearningLanguage,
) {
  const starter = includesStarter(state, language);
  return availableWords().filter(
    (word) => word.language === language && (starter || word.packId),
  );
}

export function learningSets(state: LearningState, language: LearningLanguage) {
  const starter = includesStarter(state, language);
  return availableSets().filter(
    (set) => set.language === language && (starter || set.packId),
  );
}

export function dueWords(
  state: LearningState,
  language: LearningLanguage,
  now = Date.now(),
) {
  return learningWords(state, language)
    .map((word) => ({ word, memory: wordMemory(state.events, word.id) }))
    .filter(({ memory }) => memory.seen && memory.due <= now)
    .sort(
      (a, b) =>
        a.memory.due - b.memory.due || a.word.id.localeCompare(b.word.id),
    )
    .map(({ word }) => word);
}

export function ratingDelay(
  state: LearningState,
  wordId: string,
  rating: NonNullable<LearningEvent["rating"]>,
  now = Date.now(),
) {
  const event: LearningEvent = {
    id: "preview",
    sessionId: "preview",
    setId: [...setById.values()].find((set) => set.wordIds.includes(wordId))!
      .id,
    targetId: wordId,
    targetType: "word",
    kind: "recall",
    outcome: rating === "again" ? "again" : "correct",
    source: "self",
    date: now,
    rating,
  };
  const delay = Math.max(
    0,
    wordMemory([...state.events, event], wordId).due - now,
  );
  return delay < 3600000
    ? `${Math.max(1, Math.ceil(delay / 60000))} minutes`
    : delay < DAY
      ? `${Math.ceil(delay / 3600000)} hours`
      : `${Math.ceil(delay / DAY)} ${Math.ceil(delay / DAY) === 1 ? "day" : "days"}`;
}

// Calendar dates keep day boundaries local across daylight-saving changes.
function practiceCounts(
  state: LearningState,
  language: LearningLanguage,
  dates: Date[],
) {
  const days = new Map(
    dates.map((date) => [date.toDateString(), new Set<string>()]),
  );
  for (const event of state.events) {
    if (
      event.targetType === "word" &&
      event.outcome !== "skipped" &&
      setById.get(event.setId)?.language === language
    )
      days
        .get(new Date(event.date).toDateString())
        ?.add(canonicalWordId(event.targetId));
  }
  return dates.map((date) => ({
    date,
    count: days.get(date.toDateString())!.size,
  }));
}

export function weekPractice(
  state: LearningState,
  language: LearningLanguage,
  now = Date.now(),
) {
  const monday = new Date(now);
  monday.setHours(12, 0, 0, 0);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return practiceCounts(
    state,
    language,
    Array.from({ length: 7 }, (_, index) => {
      const date = new Date(monday);
      date.setDate(date.getDate() + index);
      return date;
    }),
  );
}

export function dailyLearning(
  state: LearningState,
  language: LearningLanguage,
  now = Date.now(),
) {
  const goal = state.onboarding?.dailyWords ?? 3;
  const practiced = practiceCounts(state, language, [new Date(now)])[0].count;
  const nextReviewAt = learningWords(state, language)
    .map((word) => wordMemory(state.events, word.id))
    .filter((memory) => memory.seen && memory.due > now)
    .reduce((next, memory) => Math.min(next, memory.due), Infinity);
  return {
    goal,
    practiced,
    remaining: Math.max(0, goal - practiced),
    complete: practiced >= goal,
    nextReviewAt: Number.isFinite(nextReviewAt) ? nextReviewAt : undefined,
  };
}

export function startDailyLesson(
  state: LearningState,
  language: LearningLanguage,
  now = Date.now(),
  sessionId: string = crypto.randomUUID(),
): LearningState {
  const progress = dailyLearning(state, language, now);
  const reviewOnly = dueWords(state, language, now).length > 0;
  if (progress.complete && !reviewOnly)
    throw new Error(
      "Your daily goal is complete. Come back when a review is ready.",
    );
  const set = recommendedSet(state, language, now);
  // A skipped or removed download leaves the chosen path ready for installation.
  if (!set) return state;
  const limit = progress.complete ? progress.goal : progress.remaining;
  // End a short set at its last new card instead of padding it with cards
  // just studied. Explicit set practice and scheduled reviews keep their limits.
  const unseen = reviewOnly
    ? 0
    : set.wordIds.filter((id) => !wordMemory(state.events, id).seen).length;
  return startLesson(
    state,
    set.id,
    now,
    sessionId,
    reviewOnly,
    unseen ? Math.min(limit, unseen) : limit,
  );
}

export function recommendedSet(
  state: LearningState,
  language: LearningLanguage,
  now = Date.now(),
): WordSet | undefined {
  let sets = learningSets(state, language);
  const path = state.onboarding?.paths?.[language];
  if (path?.packId) {
    const start = learningStages.findIndex(
      ([stage]) => path.packId === `${language}-${stage}`,
    );
    const route = learningStages
      .slice(start)
      .map(([stage]) => `${language}-${stage}`);
    sets = [
      ...sets.filter((set) => !set.packId),
      ...route.flatMap((id) => sets.filter((set) => set.id === id)),
      ...sets.filter((set) => set.packId && !route.includes(set.id)),
    ];
  }
  const due = dueWords(state, language, now);
  const review = sets.find((set) =>
    due.some((word) => set.wordIds.includes(word.id)),
  );
  if (review) return review;
  if (
    path?.packId &&
    !includesStarter(state, language) &&
    !sets.some((set) => set.id === path.packId)
  )
    return undefined;
  return (
    sets.find((set) =>
      set.wordIds.some((id) => !wordMemory(state.events, id).seen),
    ) ??
    [...sets].sort((a, b) => {
      const last = (id: string) =>
        Math.max(
          0,
          ...state.sessions
            .filter((s) => s.setId === id)
            .map((s) => s.finishedAt),
        );
      return last(a.id) - last(b.id);
    })[0]
  );
}

export function startLesson(
  state: LearningState,
  setId: string,
  now = Date.now(),
  sessionId: string = crypto.randomUUID(),
  reviewOnly = false,
  wordLimit: number = state.onboarding?.dailyWords ?? 3,
): LearningState {
  const set = setById.get(setId);
  if (!set) throw new Error("This word set is unavailable.");
  if (!set.packId && !includesStarter(state, set.language))
    throw new Error("Choose Beginner 1 to study the bundled starter.");
  if (!isSetAvailable(set))
    throw new Error(
      "Install this vocabulary pack before starting its lessons.",
    );
  state = activateSession(state, set.language);
  if (state.active)
    throw new Error(
      "Finish or end your current lesson in this language before starting another.",
    );
  // Daily reviews span sets. Manual practice uses the selected set's own
  // recordings, even when a starter word and a download share recall history.
  const available = set.wordIds.filter((id) =>
    isWordAvailable(wordById.get(id)!),
  );
  const due = reviewOnly
    ? dueWords(state, set.language, now).map((word) => word.id)
    : available
        .map((id) => ({ id, memory: wordMemory(state.events, id) }))
        .filter(({ memory }) => memory.seen && memory.due <= now)
        .sort((a, b) => a.memory.due - b.memory.due)
        .map(({ id }) => id);
  const steps: LessonStep[] = due.slice(0, wordLimit).map((id) => ({
    kind: "card",
    targetId: id,
    review: true,
  }));
  if (!reviewOnly) {
    const selectedWords = available
      .filter((id) => !due.includes(id))
      .sort(
        (a, b) =>
          Number(wordMemory(state.events, a).seen) -
          Number(wordMemory(state.events, b).seen),
      )
      .slice(0, Math.max(0, wordLimit - steps.length));
    steps.push(
      ...selectedWords.map(
        (id): LessonStep => ({ kind: "card", targetId: id }),
      ),
    );
  }
  if (!steps.length) throw new Error("No words are due for review yet.");
  return {
    ...state,
    active: { id: sessionId, setId, startedAt: now, index: 0, steps },
  };
}

export function advanceLesson(
  state: LearningState,
  outcome: Outcome,
  now = Date.now(),
  recorded = false,
  rating?: LearningEvent["rating"],
  exampleId?: string,
): LearningState {
  const session = state.active;
  if (!session) throw new Error("There is no active lesson.");
  const step = session.steps[session.index];
  const isWord = ["card", "word", "recognize", "word-recall"].includes(
    step.kind,
  );
  const kinds: Record<LessonStep["kind"], EvidenceKind> = {
    card: "recall",
    word: "exposure",
    recognize: "recognition",
    expression: "exposure",
    context: "comprehension",
    imitate: "imitation",
    "word-recall": "recall",
    recall: "recall",
    respond: "response",
  };
  const event: LearningEvent = {
    id: `${session.id}-${session.index}`,
    sessionId: session.id,
    setId: session.setId,
    targetId: step.targetId,
    targetType: isWord ? "word" : "expression",
    kind: kinds[step.kind],
    outcome,
    source: ["recognize", "context"].includes(step.kind)
      ? "choice"
      : step.kind === "imitate"
        ? recorded
          ? "recording"
          : "self"
        : ["word", "expression"].includes(step.kind)
          ? "lesson"
          : "self",
    date: now,
    ...(rating ? { rating } : {}),
  };
  const events = [...state.events, event];
  if (step.kind === "card" && recorded && exampleId) {
    events.push({
      ...event,
      id: `${event.id}-imitation`,
      targetId: exampleId,
      targetType: "expression",
      kind: "imitation",
      outcome: "practiced",
      source: "recording",
      rating: undefined,
    });
  }
  if (step.kind === "expression" && outcome !== "skipped") {
    for (const id of expressionById.get(step.targetId)!.wordIds)
      events.push({
        ...event,
        id: `${event.id}-${id}`,
        targetId: id,
        targetType: "word",
        kind: "exposure",
      });
  }
  const finished = session.index + 1 === session.steps.length;
  return {
    ...state,
    events,
    active: finished ? undefined : { ...session, index: session.index + 1 },
    sessions: finished
      ? [
          ...state.sessions,
          { id: session.id, setId: session.setId, finishedAt: now },
        ]
      : state.sessions,
  };
}

export function learningEvidence(
  state: LearningState,
  language: LearningLanguage,
) {
  const ownWords = [...wordById.values()].filter(
    (word) =>
      word.language === language && canonicalWordId(word.id) === word.id,
  );
  const events = state.events.filter(
    (event) => setById.get(event.setId)?.language === language,
  );
  return {
    encountered: ownWords.filter((word) => wordMemory(events, word.id).seen)
      .length,
    recognized: ownWords.filter(
      (word) => wordMemory(events, word.id).recognized,
    ).length,
    recalled: ownWords.filter((word) => wordMemory(events, word.id).recalled)
      .length,
    understood: new Set(
      events
        .filter((e) => e.kind === "comprehension" && successful(e))
        .map((e) => e.targetId),
    ).size,
    responses: new Set(
      events
        .filter((e) => e.kind === "response" && successful(e))
        .map((e) => e.targetId),
    ).size,
    sessions: state.sessions.filter(
      (s) => setById.get(s.setId)?.language === language,
    ).length,
  };
}

// Both database reads and backup imports pass through this validator.
export function validateLearning(value: unknown): LearningState {
  const fail = (): never => {
    throw new Error(
      "Learning progress is invalid or uses an unsupported version.",
    );
  };
  if (!value || typeof value !== "object") return fail();
  const v = value as LearningState;
  const validId = (id: unknown): id is string =>
    typeof id === "string" && /^[a-zA-Z0-9-]{1,180}$/.test(id);
  const date = (n: unknown) =>
    typeof n === "number" &&
    Number.isFinite(n) &&
    n >= 0 &&
    n <= Date.now() + DAY;
  if (
    v.id !== "profile" ||
    ![1, 2].includes(v.version) ||
    !Number.isSafeInteger(v.revision) ||
    v.revision < 0 ||
    !Array.isArray(v.events) ||
    v.events.length > 100000 ||
    !Array.isArray(v.sessions) ||
    v.sessions.length > 10000
  )
    return fail();
  if (
    v.onboarding &&
    (!["starting", "some"].includes(v.onboarding.level) ||
      ![3, 5, 8].includes(v.onboarding.dailyWords))
  )
    return fail();
  if (v.onboarding?.languages !== undefined) {
    const languages = v.onboarding.languages;
    if (
      !Array.isArray(languages) ||
      !languages.length ||
      languages.length > supportedLanguages.length ||
      new Set(languages).size !== languages.length ||
      languages.some((language) => !isLanguage(language))
    )
      return fail();
  }
  if (v.onboarding?.paths !== undefined) {
    const paths = v.onboarding.paths;
    if (!paths || typeof paths !== "object" || Array.isArray(paths))
      return fail();
    for (const [language, path] of Object.entries(paths)) {
      if (
        !isLanguage(language) ||
        !path ||
        // French profiles from 1.3 predate the level picker.
        (!(
          language === "fr" &&
          path.packId === undefined &&
          path.placement === "self"
        ) &&
          !learningStages.some(
            ([stage]) => path.packId === `${language}-${stage}`,
          )) ||
        !["self", "quiz"].includes(path.placement) ||
        typeof path.readingSupport !== "boolean" ||
        (v.onboarding.languages && !v.onboarding.languages.includes(language))
      )
        return fail();
    }
  }
  for (const event of v.events) {
    if (
      !event ||
      !validId(event.id) ||
      !validId(event.sessionId) ||
      !setById.has(event.setId) ||
      !["word", "expression"].includes(event.targetType) ||
      !(event.targetType === "word" ? wordById : expressionById).has(
        event.targetId,
      ) ||
      ![
        "exposure",
        "recognition",
        "comprehension",
        "recall",
        "response",
        "imitation",
      ].includes(event.kind) ||
      !["correct", "again", "supported", "practiced", "skipped"].includes(
        event.outcome,
      ) ||
      !["choice", "self", "lesson", "recording"].includes(event.source) ||
      !date(event.date)
    )
      return fail();
    if (
      event.rating !== undefined &&
      !["again", "hard", "good", "easy"].includes(event.rating)
    )
      return fail();
    const target =
      event.targetType === "word"
        ? wordById.get(event.targetId)!
        : expressionById.get(event.targetId)!;
    if (
      target.language !== setById.get(event.setId)!.language ||
      (event.targetType === "word" &&
        ["comprehension", "response", "imitation"].includes(event.kind)) ||
      (event.targetType === "expression" && event.kind === "recognition")
    )
      return fail();
  }
  for (const session of v.sessions)
    if (
      !session ||
      !validId(session.id) ||
      !setById.has(session.setId) ||
      !date(session.finishedAt)
    )
      return fail();
  if (
    new Set(v.events.map((e) => e.id)).size !== v.events.length ||
    new Set(v.sessions.map((s) => s.id)).size !== v.sessions.length
  )
    return fail();
  const validateSession = (a: LearningSession) => {
    if (
      !validId(a.id) ||
      !setById.has(a.setId) ||
      !date(a.startedAt) ||
      !Array.isArray(a.steps) ||
      !a.steps.length ||
      a.steps.length > 100 ||
      !Number.isInteger(a.index) ||
      a.index < 0 ||
      a.index >= a.steps.length
    )
      return fail();
    for (const step of a.steps) {
      if (
        !step ||
        ![
          "card",
          "word",
          "recognize",
          "expression",
          "context",
          "imitate",
          "word-recall",
          "recall",
          "respond",
        ].includes(step.kind) ||
        (step.review !== undefined && typeof step.review !== "boolean") ||
        !(
          ["card", "word", "recognize", "word-recall"].includes(step.kind)
            ? wordById
            : expressionById
        ).has(step.targetId)
      )
        return fail();
      const target = ["card", "word", "recognize", "word-recall"].includes(
        step.kind,
      )
        ? wordById.get(step.targetId)!
        : expressionById.get(step.targetId)!;
      if (target.language !== setById.get(a.setId)!.language) return fail();
    }
  };
  if (v.active) validateSession(v.active);
  if (v.paused !== undefined) {
    if (
      !v.paused ||
      typeof v.paused !== "object" ||
      Array.isArray(v.paused) ||
      Object.keys(v.paused).some((key) => !isLanguage(key))
    )
      return fail();
    for (const [language, session] of Object.entries(v.paused)) {
      if (
        !session ||
        setById.get(session.setId)?.language !== language ||
        (v.active && setById.get(v.active.setId)!.language === language)
      )
        return fail();
      validateSession(session);
    }
  }
  const upgradeSession = (session: LearningSession | undefined) => {
    if (!session || session.steps.every((step) => step.kind === "card"))
      return session;
    const ids = [
      ...new Set(
        session.steps
          .filter((step) => wordById.has(step.targetId))
          .map((step) => step.targetId),
      ),
    ];
    const wordIds = ids.length ? ids : setById.get(session.setId)!.wordIds;
    return {
      ...session,
      id: `${session.id}-cards`,
      index: 0,
      steps: wordIds.map((id): LessonStep => ({ kind: "card", targetId: id })),
    };
  };
  return {
    ...v,
    version: 2,
    active: upgradeSession(v.active),
    paused: Object.fromEntries(
      Object.entries(v.paused ?? {}).map(([language, session]) => [
        language,
        upgradeSession(session),
      ]),
    ),
  };
}

export function mergeLearning(
  current: LearningState,
  incoming: LearningState,
): LearningState {
  const merge = <T extends { id: string }>(a: T[], b: T[]) => [
    ...new Map([...a, ...b].map((item) => [item.id, item])).values(),
  ];
  const sessions = merge(current.sessions, incoming.sessions);
  const events = merge(current.events, incoming.events);
  const reconcile = (
    a: LearningSession | undefined,
    b: LearningSession | undefined,
  ) => {
    let active = !a ? b : b?.id === a.id && b.index > a.index ? b : a;
    if (!active || sessions.some((session) => session.id === active!.id))
      return undefined;
    const savedSteps = new Set(events.map((event) => event.id));
    let index = active.index;
    while (savedSteps.has(`${active.id}-${index}`)) index++;
    if (index >= active.steps.length) active = undefined;
    else active = { ...active, index };
    return active;
  };
  const language = current.active
    ? setById.get(current.active.setId)!.language
    : incoming.active
      ? setById.get(incoming.active.setId)!.language
      : undefined;
  const byLanguage = Object.fromEntries(
    supportedLanguages.map((id) => [
      id,
      reconcile(activeSession(current, id), activeSession(incoming, id)),
    ]),
  );
  const active = language ? byLanguage[language] : undefined;
  const paused = Object.fromEntries(
    Object.entries(byLanguage).filter(
      ([key, session]) => key !== language && !!session,
    ),
  );
  return validateLearning({
    ...current,
    onboarding:
      incoming.onboarding && current.onboarding
        ? {
            ...current.onboarding,
            ...incoming.onboarding,
            languages:
              current.onboarding.languages || incoming.onboarding.languages
                ? [
                    ...new Set([
                      ...(current.onboarding.languages ?? legacyLanguages),
                      ...(incoming.onboarding.languages ?? legacyLanguages),
                    ]),
                  ]
                : undefined,
            paths: {
              ...current.onboarding.paths,
              ...incoming.onboarding.paths,
            },
          }
        : (incoming.onboarding ?? current.onboarding),
    events,
    sessions,
    active,
    paused,
    revision: current.revision + 1,
  });
}
