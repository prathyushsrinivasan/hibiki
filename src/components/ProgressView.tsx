import { ChartNoAxesCombined, Download, Play, Trash2 } from "lucide-react";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import { practiceStats } from "../practice";
import type { Attempt } from "../storage";
import { attemptPage } from "../storage";
type Props = {
  attempts: Attempt[];
  goal: number;
  goalMode: "attempts" | "minutes";
  onPlay: (a: Attempt) => void;
  onOpen: (a: Attempt) => void;
  onDownload: (a: Attempt) => void;
  onDelete: (id: string) => void;
  onRetrySave: (a: Attempt) => void;
  onStart: () => void;
  onSettings: () => void;
};
function ProgressView(p: Props) {
  const [language, setLanguage] = useState("all"),
    [phrase, setPhrase] = useState("all"),
    [limit, setLimit] = useState(30);
  const attempts = useMemo(
    () =>
      p.attempts
        .filter(
          (a) =>
            (language === "all" || a.language === language) &&
            (phrase === "all" || a.clipId === phrase),
        )
        .sort((a, b) => b.date - a.date),
    [p.attempts, language, phrase],
  );
  const [journalPage, setJournalPage] = useState<Attempt[] | null>(null),
    [pageBusy, setPageBusy] = useState(false),
    [pageError, setPageError] = useState("");
  const pageRequest = useRef(0);
  const filter = useMemo(
    () => ({
      language: language === "all" ? undefined : language,
      clipId: phrase === "all" ? undefined : phrase,
    }),
    [language, phrase],
  );
  useEffect(() => {
    let cancelled = false;
    pageRequest.current++;
    setPageBusy(false);
    setJournalPage(null);
    setLimit(30);
    setPageError("");
    void attemptPage(30, undefined, filter)
      .then((page) => {
        if (!cancelled) setJournalPage(page);
      })
      .catch(() => {
        if (!cancelled)
          setPageError(
            "Storage is unavailable. Showing this session's journal.",
          );
      });
    return () => {
      cancelled = true;
    };
  }, [p.attempts, filter]);
  const unsaved = attempts.filter((a) => a.saved === false);
  const historyRows = journalPage
    ? [...unsaved, ...journalPage].sort(
        (a, b) => b.date - a.date || b.id.localeCompare(a.id),
      )
    : attempts.slice(0, limit);
  async function loadMore() {
    if (!journalPage) {
      setLimit((n) => n + 30);
      return;
    }
    const last = journalPage.at(-1),
      request = pageRequest.current;
    setPageBusy(true);
    setPageError("");
    try {
      const page = await attemptPage(
        30,
        last ? [last.date, last.id] : undefined,
        filter,
      );
      if (request === pageRequest.current)
        setJournalPage((v) => [...(v ?? []), ...page]);
    } catch {
      if (request === pageRequest.current)
        setPageError("More recordings could not be loaded. Try again.");
    } finally {
      if (request === pageRequest.current) setPageBusy(false);
    }
  }
  const days = practiceStats(attempts),
    saved = attempts.filter((a) => a.saved !== false),
    totalSeconds = attempts.reduce((n, a) => n + a.analysis.duration, 0);
  const series = [...attempts].reverse().slice(-20),
    scored = attempts.filter((a) => a.result),
    best = scored.reduce((v, a) => Math.max(v, a.result!.overall), 0);
  const phrases = [
    ...new Map(
      p.attempts
        .filter((a) => language === "all" || a.language === language)
        .map((a) => [a.clipId, a.clipText]),
    ).entries(),
  ];
  return (
    <>
      <div className="library-selects">
        <label>
          Language
          <select
            value={language}
            onChange={(e) => {
              setLanguage(e.target.value);
              setPhrase("all");
              setLimit(30);
            }}
          >
            <option value="all">Both languages</option>
            <option value="ja">Japanese</option>
            <option value="zh">Mandarin</option>
          </select>
        </label>
        <label>
          Phrase
          <select
            value={phrase}
            onChange={(e) => {
              setPhrase(e.target.value);
              setLimit(30);
            }}
          >
            <option value="all">All phrases</option>
            {phrases.map(([id, text]) => (
              <option key={id} value={id}>
                {text}
              </option>
            ))}
          </select>
        </label>
        <button className="button secondary" onClick={p.onSettings}>
          Goals and backup
        </button>
      </div>
      <div className="progress-stats">
        <div>
          <span>SAVED RECORDINGS</span>
          <strong>{saved.length}</strong>
          <p>{attempts.length - saved.length} unsaved in this session</p>
        </div>
        <div>
          <span>BEST COMPARISON</span>
          <strong>{scored.length ? `${best}%` : "—"}</strong>
          <p>Pitch shape and speaking pace</p>
        </div>
        <div>
          <span>PRACTICE TIME</span>
          <strong>
            {(totalSeconds / 60).toFixed(1)}
            <small> min</small>
          </strong>
          <p>
            Daily goal: {p.goal} {p.goalMode}
          </p>
        </div>
      </div>
      <div className="trend-grid">
        <section className="trend-card">
          <h3>Your last 7 days</h3>
          <div className="activity-days">
            {days.map((d) => (
              <div key={d.date.toISOString()}>
                <div
                  className="activity-bar"
                  style={{
                    height: `${Math.max(5, (d.count / Math.max(1, ...days.map((x) => x.count))) * 80)}px`,
                  }}
                />
                <strong>{d.count}</strong>
                <span>{d.label}</span>
              </div>
            ))}
          </div>
          <p>{days.reduce((n, d) => n + d.count, 0)} attempts this week</p>
        </section>
        <section className="trend-card">
          <h3>Pitch and pace over time</h3>
          {series.length > 1 ? (
            <>
              <svg
                viewBox="0 0 500 130"
                role="img"
                aria-label={`Last ${series.length} attempts. Solid green pitch score; dashed orange pace score.`}
              >
                {[0, 50, 100].map((v) => (
                  <g key={v}>
                    <line
                      x1="35"
                      x2="490"
                      y1={110 - v}
                      y2={110 - v}
                      stroke="#d5ddcf"
                    />
                    <text x="0" y={114 - v}>
                      {v}
                    </text>
                  </g>
                ))}
                {(["pitch", "timing"] as const).map((key, index) => (
                  <polyline
                    key={key}
                    points={series
                      .flatMap((a, i) =>
                        a.result
                          ? [
                              `${35 + (i * 455) / (series.length - 1)},${110 - a.result[key]}`,
                            ]
                          : [],
                      )
                      .join(" ")}
                    fill="none"
                    stroke={index ? "#b85d37" : "#35704e"}
                    strokeWidth="3"
                    strokeDasharray={index ? "6 3" : undefined}
                  />
                ))}
              </svg>
              <p>
                Green: pitch · dashed orange: pace. Comparing the same phrase
                gives the clearest trend.
              </p>
            </>
          ) : (
            <p>Save two attempts to see a trend.</p>
          )}
        </section>
      </div>
      {phrase !== "all" && attempts.length > 0 && (
        <div className="comparison-history">
          <h3>Hear your progress</h3>
          {[
            ["First", attempts.at(-1)],
            ["Latest", attempts[0]],
            [
              "Best",
              [...scored].sort(
                (a, b) => b.result!.overall - a.result!.overall,
              )[0],
            ],
          ].map(([label, entry]) => {
            const a = entry as Attempt | undefined;
            return a ? (
              <button
                key={label as string}
                className="button secondary"
                onClick={() => p.onOpen(a)}
              >
                {label as string}: {a.result?.overall ?? "—"}% · open comparison
              </button>
            ) : null;
          })}
        </div>
      )}
      {pageError && <p role="status">{pageError}</p>}
      <section className="history-panel">
        <div className="aside-title">
          <h3>Your practice journal</h3>
          <span>{saved.length} saved recordings</span>
        </div>
        {!attempts.length ? (
          <div className="empty-state">
            <ChartNoAxesCombined size={36} />
            <h3>Your voice belongs here.</h3>
            <p>Record a phrase to start your practice journal.</p>
            <button className="button primary" onClick={p.onStart}>
              Start practicing
            </button>
          </div>
        ) : (
          <>
            <div className="history-list">
              {historyRows.map((a) => (
                <div className="history-row" key={a.id}>
                  <span className="history-lang">
                    {a.language === "ja" ? "日" : "中"}
                  </span>
                  <div>
                    <button
                      className="history-open"
                      onClick={() => p.onOpen(a)}
                    >
                      {a.clipText}
                    </button>
                    <small>
                      {a.saved === false ? "Unsaved · " : ""}
                      {new Date(a.date).toLocaleString(undefined, {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}{" "}
                      · {a.analysis.duration.toFixed(1)}s
                    </small>
                    {a.saved === false && (
                      <button
                        className="text-button"
                        onClick={() => p.onRetrySave(a)}
                      >
                        Retry save
                      </button>
                    )}
                  </div>
                  <span className="history-score">
                    {a.result?.overall ?? "—"}
                    <small>% match</small>
                  </span>
                  <div className="history-actions">
                    <button
                      className="icon-button"
                      aria-label={`Play attempt for ${a.clipText}`}
                      onClick={() => p.onPlay(a)}
                    >
                      <Play size={17} />
                    </button>
                    <button
                      className="icon-button"
                      aria-label={`Download attempt for ${a.clipText}`}
                      onClick={() => p.onDownload(a)}
                    >
                      <Download size={17} />
                    </button>
                    <button
                      className="icon-button delete-button"
                      aria-label={`Delete attempt for ${a.clipText}`}
                      onClick={() => p.onDelete(a.id)}
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
            {historyRows.length < attempts.length && (
              <button
                className="button secondary"
                disabled={pageBusy}
                onClick={() => void loadMore()}
              >
                {pageBusy ? "Loading recordings..." : "Show 30 more recordings"}
              </button>
            )}
          </>
        )}
      </section>
      <p className="source-note">
        Recordings stay in this browser. Export a backup to keep your collection
        or move it to another device.
      </p>
    </>
  );
}
export default memo(ProgressView);
