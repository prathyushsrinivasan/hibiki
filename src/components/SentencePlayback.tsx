import { useEffect, useState } from "react";
import { Play, Square } from "lucide-react";
import type { Clip } from "../storage";
import type { PlaybackOptions } from "../usePlayback";
import { sentencePlaybackBlob } from "../sentencePlayback";

export default function SentencePlayback({
  clip,
  speed,
  onSpeed,
  playing,
  disabled,
  onPlay,
  onStop,
}: {
  clip: Clip;
  speed: number;
  onSpeed: (speed: number) => void;
  playing: boolean;
  disabled: boolean;
  onPlay: (options: PlaybackOptions) => void;
  onStop: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [duration, setDuration] = useState(clip.duration ?? 0);
  const [start, setStart] = useState(0);
  const [end, setEnd] = useState(clip.duration ?? 0);
  const [repeat, setRepeat] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (clip.url) void sentencePlaybackBlob(clip.url).catch(() => {});
  }, [clip.url]);
  useEffect(() => {
    if (!open || duration || !clip.url) return;
    const controller = new AbortController();
    setError("");
    // Use the original URL for metadata, including installed pack Blob URLs.
    const audio = new Audio();
    const finish = () => {
      if (controller.signal.aborted) return;
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
        setEnd(audio.duration);
      } else setError("Section controls could not load. Try again.");
    };
    audio.preload = "metadata";
    audio.onloadedmetadata = finish;
    audio.onerror = finish;
    audio.src = clip.url;
    const timeout = setTimeout(finish, 10000);
    return () => {
      controller.abort();
      clearTimeout(timeout);
      audio.onloadedmetadata = null;
      audio.onerror = null;
      audio.removeAttribute("src");
      audio.load();
    };
  }, [open, duration, clip.url, retry]);
  return (
    <div className="sentence-playback-controls">
      <label className="sentence-speed">
        Speed
        <select
          aria-label="Sentence playback speed"
          value={speed}
          disabled={disabled}
          onChange={(event) => onSpeed(Number(event.target.value))}
        >
          <option value="0.6">0.6×</option>
          <option value="0.8">0.8×</option>
          <option value="1">1×</option>
        </select>
      </label>
      <details
        className="sentence-section"
        onToggle={(event) => setOpen(event.currentTarget.open)}
      >
        <summary>Choose a section</summary>
        {duration > 0 ? (
          <div className="sentence-section-options">
            <label>
              Start · {start.toFixed(1)}s
              <input
                aria-label="Sentence section start"
                type="range"
                min={0}
                max={Math.max(0, end - 0.1)}
                step="0.1"
                value={start}
                disabled={disabled}
                onChange={(event) => {
                  onStop();
                  setStart(Number(event.target.value));
                }}
              />
            </label>
            <label>
              End · {end.toFixed(1)}s
              <input
                aria-label="Sentence section end"
                type="range"
                min={start + 0.1}
                max={duration}
                step="0.1"
                value={end}
                disabled={disabled}
                onChange={(event) => {
                  onStop();
                  setEnd(Number(event.target.value));
                }}
              />
            </label>
            <label className="sentence-section-repeat">
              <input
                type="checkbox"
                checked={repeat}
                disabled={disabled}
                onChange={(event) => {
                  onStop();
                  setRepeat(event.target.checked);
                }}
              />{" "}
              Repeat section
            </label>
            <button
              className="button secondary"
              disabled={disabled}
              onClick={() => {
                if (playing) onStop();
                else onPlay({ start, end, repeat });
              }}
            >
              {playing ? <Square size={16} /> : <Play size={16} />}
              {playing ? "Stop playback" : "Play section"}
            </button>
          </div>
        ) : (
          <p role="status">
            {error || "Loading section controls…"}
            {error && (
              <button
                className="learning-link"
                onClick={() => setRetry((value) => value + 1)}
              >
                Retry section controls
              </button>
            )}
          </p>
        )}
      </details>
    </div>
  );
}
