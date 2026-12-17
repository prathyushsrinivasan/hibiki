import { ExternalLink, Play } from "lucide-react";
import { useEffect, useState } from "react";
import type { Dialogue } from "../dialogue";
import { backgroundEvent } from "../native";
import Dialog from "./Dialog";
import "./dialogue.css";

export default function DialogueClips({
  clips,
  disabled,
  onStop,
}: {
  clips: Dialogue[];
  disabled: boolean;
  onStop: () => void;
}) {
  const [online, setOnline] = useState(navigator.onLine);
  const [selected, select] = useState<Dialogue>();
  useEffect(() => {
    const close = () => select(undefined);
    const update = () => {
      setOnline(navigator.onLine);
      if (!navigator.onLine) close();
    };
    const visibility = () => {
      if (document.hidden) close();
    };
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    window.addEventListener(backgroundEvent, close);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
      window.removeEventListener(backgroundEvent, close);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);

  return (
    <section className="dialogue-clips" aria-label="Japanese dialogue">
      <h3 className="card-block-label">Hear it on YouTube</h3>
      {!online && <span role="status">Connect to watch these clips.</span>}
      {clips.map((clip) => (
        <button
          key={`${clip.videoId}-${clip.start}`}
          disabled={disabled || !online}
          aria-haspopup="dialog"
          onClick={() => {
            onStop();
            select(clip);
          }}
        >
          <Play size={17} aria-hidden="true" />
          {clip.scene}
          <small>{clip.end - clip.start}s</small>
        </button>
      ))}
      {selected && (
        <Dialog
          className="dialogue-player"
          busy={false}
          onClose={() => select(undefined)}
        >
          <h2 id="modal-title">{selected.scene}</h2>
          <p>
            {selected.channel} · {selected.end - selected.start} seconds
          </p>
          <iframe
            title={`YouTube: ${selected.scene}`}
            src={`https://www.youtube-nocookie.com/embed/${selected.videoId}?start=${selected.start}&end=${selected.end}&playsinline=1&cc_lang_pref=ja`}
            referrerPolicy="strict-origin-when-cross-origin"
            allow="encrypted-media; fullscreen"
            allowFullScreen
          />
          {selected.subtitle && (
            <div>
              <p lang="ja">{selected.subtitle.text}</p>
              <a
                href={selected.subtitle.permissionUrl}
                target="_blank"
                rel="noopener"
              >
                {selected.subtitle.credit}
              </a>
            </div>
          )}
          <a
            className="learning-link"
            href={`https://www.youtube.com/watch?v=${selected.videoId}&t=${selected.start}s`}
            target="_blank"
            rel="noopener"
          >
            Open on YouTube <ExternalLink size={16} />
          </a>
        </Dialog>
      )}
    </section>
  );
}
