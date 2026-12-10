import { useEffect, useState } from "react";
import { Play, Square } from "lucide-react";
import type { Clip } from "../storage";
import type { PlaybackOptions } from "../usePlayback";
import type { VoiceRange } from "../analysisClient";
import { sentencePlaybackBlob } from "../sentencePlayback";
import NativePitchContour from "./NativePitchContour";

export function useSentenceSection(duration = 0) {
  return useState({
    open: false,
    duration,
    start: 0,
    end: duration,
    repeat: false,
  });
}

export default function SentencePlayback({
  clip,
  speed,
  onSpeed,
  playing,
  disabled,
  onPlay,
  onStop,
  cursor,
  onSeek,
  range,
  graphOpen = false,
  onShowGraph,
  sectionState,
  graphId,
}: {
  clip: Clip;
  speed: number;
  onSpeed: (speed: number) => void;
  playing: boolean;
  disabled: boolean;
  onPlay: (options: PlaybackOptions) => void;
  onStop: () => void;
  cursor: number;
  onSeek: (time: number) => void;
  range: VoiceRange;
  graphOpen?: boolean;
  onShowGraph?: () => void;
  sectionState?: ReturnType<typeof useSentenceSection>;
  graphId?: string;
}) {
  const localSection = useSentenceSection(clip.duration);
  const [section, setSection] = sectionState ?? localSection;
  const { open, duration, start, end, repeat } = section;
  useEffect(() => {
    if (clip.url) void sentencePlaybackBlob(clip.url).catch(() => {});
  }, [clip.url]);
  function seek(time: number) {
    const bounded = open ? Math.max(start, Math.min(end - 0.01, time)) : time;
    if (playing) onSeek(bounded);
    else
      onPlay({
        start: bounded,
        end: open ? end : undefined,
        repeat: open && repeat,
        repeatStart: open ? start : undefined,
      });
  }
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
        open={open}
        onToggle={(event) => {
          if (event.currentTarget.open === open) return;
          onStop();
          const nextOpen = event.currentTarget.open;
          setSection((previous) => ({ ...previous, open: nextOpen }));
          if (event.currentTarget.open) onShowGraph?.();
        }}
      >
        <summary
          aria-disabled={disabled}
          onClick={(event) => {
            if (disabled) event.preventDefault();
          }}
        >
          Choose a section
        </summary>
        {duration > 0 && (
          <div className="sentence-section-options">
            <output aria-live="polite">
              {start.toFixed(1)}–{end.toFixed(1)}s
            </output>
            <label className="sentence-section-repeat">
              <input
                type="checkbox"
                checked={repeat}
                disabled={disabled}
                onChange={(event) => {
                  onStop();
                  const checked = event.target.checked;
                  setSection((previous) => ({ ...previous, repeat: checked }));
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
        )}
      </details>
      <section
        id={graphId}
        className="card-prosody"
        hidden={!graphOpen && !open}
      >
        {clip.url && (
          <NativePitchContour
            url={clip.url}
            range={range}
            cursor={playing ? cursor : 0}
            onDuration={(value) => {
              setSection((previous) => ({
                ...previous,
                duration: value,
                end: previous.end || value,
              }));
            }}
            onSeek={disabled ? undefined : seek}
            selection={
              open && !disabled && duration > 0
                ? {
                    start,
                    end,
                    onChange: (nextStart, nextEnd) => {
                      onStop();
                      setSection((previous) => ({
                        ...previous,
                        start: nextStart,
                        end: nextEnd,
                      }));
                    },
                  }
                : undefined
            }
          />
        )}
      </section>
    </div>
  );
}
