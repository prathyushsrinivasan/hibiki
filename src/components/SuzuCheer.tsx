import { useEffect, useRef, useState } from "react";
import suzuIcon from "../suzu-icon.png";

// Decorative and self-contained. A failed runtime load must never block
// the learner from reading the summary or returning to Learn.
export function SuzuCheer() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    async function play() {
      const { openSuzu } = await import("../suzu");
      if (signal.aborted) return;
      const player = await openSuzu(
        canvas.current!,
        signal,
        motion.matches,
        "celebrate",
      );
      if (!player || signal.aborted) return;
      const pause = () => player.pause(motion.matches);
      motion.addEventListener("change", pause, { signal });
      pause();
    }
    play().catch(() => {
      if (!signal.aborted) setFailed(true);
    });
    return () => controller.abort();
  }, []);

  return (
    <div className="suzu-cheer" aria-hidden="true">
      {failed ? <img src={suzuIcon} alt="" /> : <canvas ref={canvas} />}
    </div>
  );
}
