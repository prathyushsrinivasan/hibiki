import { isLanguage, languageName, languages } from "../languages";
import {
  ChartNoAxesCombined,
  ChevronDown,
  Download,
  SlidersHorizontal,
  Play,
  Square,
  Trash2,
} from "lucide-react";
import {
  memo,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { Attempt } from "../storage";
import { attemptPage } from "../storage";
type Props = {
  children: ReactNode;
  playing: string;
  attempts: Attempt[];
  onPlay: (a: Attempt) => void;
  onOpen: (a: Attempt) => void;
  onDownload: (a: Attempt) => void;
  onDelete: (id: string) => void;
  onRetrySave: (a: Attempt) => void;
  onStart: () => void;
  onSettings: () => void;
};
function ProgressView(p: Props) {
  const [expandedId, setExpandedId] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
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
  const saved = attempts.filter((a) => a.saved !== false);
  const phrases = [
    ...new Map(
      p.attempts
        .filter((a) => language === "all" || a.language === language)
        .map((a) => [a.clipId, a.clipText]),
    ).entries(),
  ];
  return (
    <>
      <section className="history-panel">
        {p.children}
        <div className="aside-title">
          <h2>Practice journal</h2>

          <button
            className="icon-button"
            aria-label="Journal filters"
            title="Journal filters"
            aria-expanded={filtersOpen}
            onClick={() => setFiltersOpen(!filtersOpen)}
          >
            <SlidersHorizontal size={20} />
          </button>
        </div>
        {filtersOpen && (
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
                <option value="all">All languages</option>
                {languages.map((id) => (
                  <option key={id} value={id}>
                    {languageName(id)}
                  </option>
                ))}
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
          </div>
        )}
        {!filtersOpen && (language !== "all" || phrase !== "all") && (
          <button
            className="learning-link"
            onClick={() => {
              setLanguage("all");
              setPhrase("all");
            }}
          >
            Clear journal filters
          </button>
        )}
        {pageError && <p role="status">{pageError}</p>}

        {!attempts.length ? (
          <div className="empty-state">
            <ChartNoAxesCombined size={36} />
            <h3>
              {p.attempts.length
                ? "No matching recordings."
                : "No recordings yet."}
            </h3>
            <p>Record a phrase to start your practice journal.</p>
            <button className="button primary" onClick={p.onStart}>
              Start learning
            </button>
          </div>
        ) : (
          <>
            <div className="history-list">
              {historyRows.map((a) => (
                <div className="history-row" key={a.id}>
                  <button
                    className="history-play"
                    aria-label={`${p.playing === a.id ? "Stop" : "Play"} attempt for ${a.clipText}`}
                    onClick={() => p.onPlay(a)}
                  >
                    {p.playing === a.id ? (
                      <Square fill="currentColor" size={18} />
                    ) : (
                      <Play fill="currentColor" size={20} />
                    )}
                  </button>
                  <div className="history-info">
                    <button
                      className="history-open"
                      onClick={() => p.onOpen(a)}
                    >
                      {a.clipText}
                    </button>
                    <small
                      className={
                        a.saved === false || expandedId === a.id
                          ? undefined
                          : "sr-only"
                      }
                    >
                      {a.saved === false ? "Unsaved · " : ""}
                      {isLanguage(a.language)
                        ? languageName(a.language)
                        : a.language}{" "}
                      ·{" "}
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
                  <button
                    className="journal-wave"
                    aria-label={`Recording details for ${a.clipText}`}
                    aria-expanded={expandedId === a.id}
                    onClick={() =>
                      setExpandedId(expandedId === a.id ? "" : a.id)
                    }
                    data-playing={p.playing === a.id}
                  >
                    {[6, 12, 19, 28, 15, 23, 9, 14, 20, 11, 6].map(
                      (height, i) => (
                        <i
                          key={i}
                          style={{ height, animationDelay: i * 0.08 + "s" }}
                        />
                      ),
                    )}
                    <ChevronDown size={18} aria-hidden="true" />
                  </button>
                  {expandedId === a.id && (
                    <div className="history-details">
                      <span className="history-score">
                        {a.result?.overall ?? "—"}
                        <small>% match</small>
                      </span>
                      <div className="history-actions">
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
                  )}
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
      <div className="journal-footer">
        <span>
          {saved.length} saved {saved.length === 1 ? "recording" : "recordings"}
        </span>
        <button className="button secondary" onClick={p.onSettings}>
          Backup and settings
        </button>
      </div>
      <p className="source-note">
        Recordings stay on this device. Export a backup to keep your collection
        or move it to another device.
      </p>
    </>
  );
}
export default memo(ProgressView);
