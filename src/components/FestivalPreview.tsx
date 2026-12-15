import { Hand, Pause, Play } from "lucide-react";
import { useEffect, useState } from "react";
import { Calico } from "./FestivalArt";
import FrenchCat, {
  frenchPoses,
  poseDescription,
  type FrenchPose,
} from "./FrenchCat";
import "./festival-preview.css";

export default function FestivalPreview({
  frenchPose,
}: {
  frenchPose?: FrenchPose;
}) {
  const [paused, setPaused] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [jumping, setJumping] = useState(false);
  const [selected, setSelected] = useState<FrenchPose>();
  const pose = selected ?? frenchPose;
  function pause(value: boolean) {
    setPaused(value);
    setJumping(false);
  }
  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => pause(motion.matches);
    motion.addEventListener("change", update);
    return () => motion.removeEventListener("change", update);
  }, []);

  return (
    <>
      <button
        type="button"
        className="festival-play icon-button"
        aria-label={paused ? "Play animation" : "Pause animation"}
        onClick={() => pause(!paused)}
      >
        {paused ? (
          <Play size={18} fill="currentColor" />
        ) : (
          <Pause size={18} fill="currentColor" />
        )}
      </button>
      <div className="festival">
        <h2 id="modal-title">{pose ? "French cat" : "Festival cat"}</h2>
        {pose && (
          <span className="sr-only" aria-live="polite">
            {poseDescription[pose]}
          </span>
        )}
        <button
          type="button"
          className="festival-stage"
          data-paused={paused}
          data-jumping={jumping}
          onClick={() => {
            if (pose) {
              const next = (frenchPoses.indexOf(pose) + 1) % frenchPoses.length;
              setSelected(frenchPoses[next]);
            } else setJumping(paused ? !jumping : true);
          }}
          onPointerMove={(event) => {
            if (pose) return;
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
          <span
            className="festival-pose"
            onAnimationEnd={(event) => {
              if (event.animationName === "festival-jump") setJumping(false);
            }}
          >
            {pose ? <FrenchCat pose={pose} /> : <Calico animated />}
          </span>
          <span className="festival-cue">
            <Hand size={18} aria-hidden="true" />
            {paused || pose
              ? "Tap to switch poses"
              : "Tap for a festival cheer"}
          </span>
        </button>
      </div>
    </>
  );
}
