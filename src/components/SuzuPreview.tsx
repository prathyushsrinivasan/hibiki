import { Hand, Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { openSuzu } from "../suzu";
import "./suzu.css";

export default function SuzuPreview() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [player, setPlayer] = useState<Awaited<ReturnType<typeof openSuzu>>>();
  const [error, setError] = useState(false);
  const [paused, setPaused] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  useEffect(() => {
    const controller = new AbortController();
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    motion.addEventListener("change", () => setPaused(motion.matches), {
      signal: controller.signal,
    });
    openSuzu(canvas.current!, controller.signal, motion.matches)
      .then((instance) => {
        if (!controller.signal.aborted) setPlayer(instance);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, []);
  useEffect(() => player?.pause(paused), [player, paused]);

  return (
    <>
      <button
        type="button"
        className="suzu-play icon-button"
        aria-label={paused ? "Play animation" : "Pause animation"}
        onClick={() => setPaused(!paused)}
        disabled={!player}
      >
        {paused ? (
          <Play size={18} fill="currentColor" />
        ) : (
          <Pause size={18} fill="currentColor" />
        )}
      </button>
      <div className="suzu">
        <h2 id="modal-title">
          Suzu <span lang="ja">すず</span>
        </h2>
        <button
          type="button"
          className="suzu-stage"
          disabled={!player}
          onClick={() => player?.tap()}
          onPointerMove={(event) => {
            const rect = canvas.current!.getBoundingClientRect();
            player?.look(
              (event.clientX - rect.left) / rect.width,
              (event.clientY - rect.top) / rect.height,
            );
          }}
          onPointerLeave={() => player?.look()}
          onPointerCancel={() => player?.look()}
        >
          <canvas
            ref={canvas}
            role="img"
            aria-label="Suzu, a white calico standing on two legs in a blue happi coat and a red and white festival headband"
          />
          <span className="suzu-cue">
            {player && <Hand size={18} aria-hidden="true" />}
            {error
              ? "Couldn’t load Suzu. Close and try again."
              : !player
                ? "Opening…"
                : paused
                  ? "Tap Suzu to switch poses"
                  : "Tap Suzu for a festival cheer"}
          </span>
        </button>
      </div>
    </>
  );
}
