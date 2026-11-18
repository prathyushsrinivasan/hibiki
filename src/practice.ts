import type { Attempt, Clip } from "./storage";
export function reviewQueue(
  clips: Clip[],
  attempts: Attempt[],
  now = Date.now(),
): Clip[] {
  const latest = new Map<string, Attempt>();
  for (const attempt of attempts)
    if (
      attempt.saved !== false &&
      (!latest.has(attempt.clipId) ||
        latest.get(attempt.clipId)!.date < attempt.date)
    )
      latest.set(attempt.clipId, attempt);
  const priorities = new Map(
    clips.map((clip) => {
      const attempt = latest.get(clip.id);
      if (!attempt) return [clip.id, 1000] as const;
      const score = attempt.result?.overall ?? 0,
        days = (now - attempt.date) / 86400000;
      const interval = score >= 85 ? 7 : score >= 60 ? 3 : 1;
      return [clip.id, (days / interval) * 100 + (100 - score)] as const;
    }),
  );
  return [...clips].sort(
    (a, b) => priorities.get(b.id)! - priorities.get(a.id)!,
  );
}
export function practiceStats(attempts: Attempt[], now = new Date()) {
  return Array.from({ length: 7 }, (_, i) => {
    const day = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - (6 - i),
    );
    const next = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1);
    const entries = attempts.filter(
      (a) =>
        a.saved !== false && a.date >= day.getTime() && a.date < next.getTime(),
    );
    return {
      date: day,
      label: day.toLocaleDateString(undefined, { weekday: "short" }),
      count: entries.length,
      seconds: entries.reduce((v, a) => v + a.analysis.duration, 0),
    };
  });
}
