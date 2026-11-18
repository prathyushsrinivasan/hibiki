import {
  ArrowRight,
  Heart,
  Pencil,
  Play,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { memo, useMemo, useState } from "react";
import { reviewQueue } from "../practice";
import type { Attempt, Clip } from "../storage";
type Props = {
  clips: Clip[];
  language: "ja" | "zh";
  attempts: Attempt[];
  favorites: string[];
  onFavorite: (id: string) => void;
  onChoose: (clip: Clip) => void;
  onPreview: (clip: Clip) => void;
  onEdit: (clip: Clip) => void;
  onDelete: (clip: Clip) => void;
  onImport: () => void;
  onGuide: () => void;
};
function LibraryView(p: Props) {
  const [search, setSearch] = useState(""),
    [filter, setFilter] = useState("all"),
    [sort, setSort] = useState("review"),
    [difficulty, setDifficulty] = useState("all"),
    [tag, setTag] = useState("all");
  const available = p.clips.filter((c) => c.language === p.language);
  const tags = [...new Set(available.flatMap((c) => c.tags ?? []))];
  const clips = useMemo(() => {
    const query = search.normalize("NFKC").toLocaleLowerCase().trim();
    const result = p.clips.filter(
      (c) =>
        c.language === p.language &&
        (filter === "all" ||
          (filter === "mine" && !!(c.blob || c.local)) ||
          (filter === "native" && !(c.blob || c.local)) ||
          (filter === "favorite" && p.favorites.includes(c.id))) &&
        (difficulty === "all" || (c.difficulty ?? "Beginner") === difficulty) &&
        (tag === "all" || c.tags?.includes(tag)) &&
        `${c.text} ${c.reading} ${c.meaning} ${c.category} ${(c.tags ?? []).join(" ")}`
          .normalize("NFKC")
          .toLocaleLowerCase()
          .includes(query),
    );
    if (sort === "review") return reviewQueue(result, p.attempts);
    return result.sort((a, b) =>
      sort === "duration"
        ? (a.duration ?? Infinity) - (b.duration ?? Infinity)
        : a.text.localeCompare(b.text, p.language),
    );
  }, [
    p.clips,
    p.language,
    p.attempts,
    p.favorites,
    search,
    filter,
    sort,
    difficulty,
    tag,
  ]);
  return (
    <>
      <div className="library-toolbar">
        <div className="filter-tabs" aria-label="Audio collection">
          {[
            ["all", "All audio"],
            ["native", "Built-in audio"],
            ["mine", "My uploads"],
            ["favorite", "Favorites"],
          ].map(([value, label]) => (
            <button
              key={value}
              aria-pressed={filter === value}
              className={filter === value ? "active" : ""}
              onClick={() => setFilter(value)}
            >
              {label}
            </button>
          ))}
        </div>
        <label className="search-box">
          <Search size={18} />
          <input
            aria-label="Search audio"
            placeholder="Find a phrase, reading, or tag…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
      </div>
      <div className="library-selects">
        <label>
          Sort
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="review">Due for review</option>
            <option value="title">Title</option>
            <option value="duration">Shortest first</option>
          </select>
        </label>
        <label>
          Level
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
          >
            <option value="all">All levels</option>
            {["Beginner", "Intermediate", "Advanced"].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <label>
          Tag
          <select value={tag} onChange={(e) => setTag(e.target.value)}>
            <option value="all">All tags</option>
            {tags.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <span>{clips.length} clips</span>
      </div>
      <div className="library-grid">
        {clips.map((clip) => (
          <article className="library-card" key={clip.id}>
            <div className="library-card-top">
              <span className="tag">
                {clip.blob || clip.local
                  ? "YOUR COLLECTION"
                  : "HUMAN RECORDING"}
              </span>
              <button
                className="icon-button"
                aria-label={`Favorite ${clip.text}`}
                aria-pressed={p.favorites.includes(clip.id)}
                onClick={() => p.onFavorite(clip.id)}
              >
                <Heart
                  size={18}
                  fill={p.favorites.includes(clip.id) ? "currentColor" : "none"}
                />
              </button>
            </div>
            <h2 lang={p.language}>{clip.text}</h2>
            <p className="romanization">{clip.reading}</p>
            <p>{clip.meaning || "Your imported audio"}</p>
            <div className="clip-tags">
              <span>{clip.difficulty ?? "Beginner"}</span>
              {clip.duration && <span>{clip.duration.toFixed(1)}s</span>}
              {clip.tags?.map((t) => (
                <span key={t}>{t}</span>
              ))}
            </div>
            <div className="library-card-bottom">
              <button
                className="button secondary"
                aria-label={`Preview ${clip.text}`}
                onClick={() => p.onPreview(clip)}
              >
                <Play size={16} />
                Preview
              </button>
              <button
                className="button primary"
                onClick={() => p.onChoose(clip)}
              >
                Practice
                <ArrowRight size={16} />
              </button>
            </div>
            {(clip.blob || clip.local) && (
              <div className="clip-edit-actions">
                <button
                  className="button secondary"
                  aria-label={`Edit ${clip.text}`}
                  onClick={() => p.onEdit(clip)}
                >
                  <Pencil size={15} />
                  Edit / trim
                </button>
                <button
                  className="icon-button delete-button"
                  aria-label={`Delete ${clip.text} and its attempts`}
                  onClick={() => p.onDelete(clip)}
                >
                  <Trash2 size={17} />
                </button>
              </div>
            )}
          </article>
        ))}
        <button className="add-card" onClick={p.onImport}>
          <span>
            <Plus size={24} />
          </span>
          <strong>Your world. Your material.</strong>
          <p>
            Add a sentence, conversation,
            <br />
            or a favorite scene.
          </p>
          <span className="text-button">Import audio</span>
        </button>
      </div>
      {!clips.length && (
        <p className="empty-inline">
          No matching clips. Try another search, level, or tag.
        </p>
      )}
      <p className="source-note">
        Built-in voices retain their individual licenses.{" "}
        <button onClick={p.onGuide}>View audio credits</button>. Your imports
        stay on this device.
      </p>
    </>
  );
}
export default memo(LibraryView);
