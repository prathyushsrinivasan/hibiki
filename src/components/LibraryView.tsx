import { ArrowRight, Pencil, Play, Search, Trash2 } from "lucide-react";
import { memo, useEffect, useMemo, useState } from "react";
import type { Clip } from "../storage";
type Props = {
  clips: Clip[];
  language: "ja" | "zh";
  onChoose: (clip: Clip) => void;
  onPreview: (clip: Clip) => void;
  onEdit: (clip: Clip) => void;
  onDelete: (clip: Clip) => void;
  onImport: () => void;
  onGuide: () => void;
};
function LibraryView(p: Props) {
  const [search, setSearch] = useState("");
  const [uploadsOnly, setUploadsOnly] = useState(false);
  const [limit, setLimit] = useState(20);
  useEffect(() => setLimit(20), [search, uploadsOnly, p.language]);
  const clips = useMemo(() => {
    const query = search.normalize("NFKC").toLocaleLowerCase().trim();
    return p.clips.filter(
      (c) =>
        c.language === p.language &&
        (!uploadsOnly || c.local || c.blob) &&
        `${c.text} ${c.reading} ${c.meaning} ${c.category} ${(c.tags ?? []).join(" ")}`
          .normalize("NFKC")
          .toLocaleLowerCase()
          .includes(query),
    );
  }, [p.clips, p.language, search, uploadsOnly]);
  return (
    <>
      <div className="library-toolbar">
        <button
          className="button secondary"
          aria-pressed={uploadsOnly}
          onClick={() => setUploadsOnly(!uploadsOnly)}
        >
          My uploads
        </button>
        <label className="search-box">
          <Search size={18} />
          <input
            aria-label="Search audio"
            placeholder="Find a phrase or reading…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
      </div>
      <div className="library-grid">
        {clips.slice(0, limit).map((clip) => (
          <article className="library-card" key={clip.id}>
            <h2 lang={p.language}>{clip.text}</h2>
            <p className="romanization">{clip.reading}</p>
            <p>{clip.meaning || "Your imported audio"}</p>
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
      </div>
      {clips.length > limit && (
        <button
          className="button secondary"
          onClick={() => setLimit((value) => value + 20)}
        >
          Show 20 more clips
        </button>
      )}
      {!clips.length && (
        <p className="empty-inline">No matching clips. Try another search.</p>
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
