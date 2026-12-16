import { Hand, Pause, Play } from "lucide-react";
import { useEffect, useState } from "react";
import { CatArt } from "./FestivalArt";
import {
  catPoses,
  isJapanesePose,
  poseDescription,
  type CatPose,
} from "./catPoses";
import "./festival-preview.css";

export default function FestivalPreview({ dailyPose }: { dailyPose: CatPose }) {
  const [paused, setPaused] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [selected, setSelected] = useState<CatPose>();
  const pose = selected ?? dailyPose;
  const japanese = isJapanesePose(pose);
  const poses: readonly CatPose[] = japanese ? catPoses.ja : catPoses.fr;
  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setPaused(motion.matches);
    motion.addEventListener("change", update);
    return () => motion.removeEventListener("change", update);
  }, []);

  return (
    <>
      <button
        type="button"
        className="festival-play icon-button"
        aria-label={paused ? "Play animation" : "Pause animation"}
        onClick={() => setPaused(!paused)}
      >
        {paused ? (
          <Play size={18} fill="currentColor" />
        ) : (
          <Pause size={18} fill="currentColor" />
        )}
      </button>
      <div className="festival">
        <h2 id="modal-title">{japanese ? "Festival cat" : "French cat"}</h2>
        <span className="sr-only" aria-live="polite">
          {poseDescription[pose]}
        </span>
        <button
          type="button"
          className="festival-stage"
          data-paused={paused}
          onClick={() =>
            setSelected(poses[(poses.indexOf(pose) + 1) % poses.length])
          }
          onPointerMove={(event) => {
            if (!japanese || paused) return;
            const target = event.currentTarget;
            const rect = target.getBoundingClientRect();
            const tilt = 14 * ((event.clientX - rect.left) / rect.width - 0.5);
            target.style.setProperty("--tilt", tilt + "deg");
          }}
          onPointerLeave={(event) =>
            event.currentTarget.style.removeProperty("--tilt")
          }
          onPointerCancel={(event) =>
            event.currentTarget.style.removeProperty("--tilt")
          }
        >
          <span className="festival-pose">
            <CatArt pose={pose} />
          </span>
          <span className="festival-cue">
            <Hand size={18} aria-hidden="true" />
            Tap to switch poses
          </span>
        </button>
      </div>
    </>
  );
}
