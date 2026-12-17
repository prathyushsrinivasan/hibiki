import { useEffect, useLayoutEffect, useRef } from "react";
import type { LearningLanguage } from "../languages";
import { CatPortrait } from "./FestivalArt";
import "./card-tour.css";

type Step = {
  id: string;
  target: string;
  title: string;
  body: string;
  listen?: boolean;
};
export function tourSteps(
  wordAudio: boolean,
  sentence: boolean,
  speaking: boolean,
) {
  const steps: Step[] = [
    {
      id: "word",
      target: ".card-word-front",
      title: wordAudio ? "Hear the word" : "Meet the word",
      body: wordAudio
        ? "Tap the speaker to hear this word on its own. Try saying it back."
        : "Read the word and its sound guide. Try to recall what it means.",
      listen: wordAudio,
    },
  ];
  if (sentence) {
    steps.push(
      {
        id: "sentence",
        target: ".card-practice-step .sentence-listen",
        title: "Listen in context",
        body: "Tap to play the sentence. After the tour, use the eye to reveal the text.",
        listen: true,
      },
      {
        id: "pitch",
        target: ".card-practice-step .card-prosody",
        title: "Follow the pitch",
        body: "Tap the graph to listen for rises and falls. After the tour, slow the audio or repeat a section.",
        listen: true,
      },
    );
    if (speaking)
      steps.push({
        id: "speak",
        target: ".inline-record-controls",
        title: "Try speaking",
        body: "After the tour, you can record the sentence and compare your pitch and pace. The microphone is optional.",
      });
  }
  steps.push(
    {
      id: "meaning",
      target: ".card-reveal",
      title: "Check your guess",
      body: "Think of the meaning first. Tap Show meaning to preview the other side.",
    },
    {
      id: "rate",
      target: ".anki-ratings",
      title: "Rate your recall",
      body: "Again brings it back soon. Hard, Good and Easy wait longer. This preview won’t save a rating.",
    },
  );
  return steps;
}

export default function CardTour({
  step,
  index,
  count,
  language,
  playing,
  onPlay,
  onMove,
}: {
  step: Step;
  index: number;
  count: number;
  language: LearningLanguage;
  playing: boolean;
  onPlay: () => void;
  onMove: (next: number | null) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    const node = dialog.current!;
    node.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      node.close();
      document.body.style.overflow = overflow;
    };
  }, []);
  useEffect(() => {
    const node = dialog.current!;
    const card = node.closest(".word-study-card")!;
    const target =
      card.querySelector<HTMLElement>(step.target) ??
      card.querySelector<HTMLElement>(".card-word-front")!;
    const box = panel.current!,
      spot = ring.current!;
    next.current?.focus({ preventScroll: true });
    let frame = 0;
    function place() {
      const h = node.clientHeight,
        w = node.clientWidth;
      const margin = h < 480 ? 10 : 16;
      const height = box.offsetHeight;
      // Reserve space on the roomier side. A rotation or the pitch graph
      // finishing its layout can change which side fits.
      const offset = node.getBoundingClientRect().top;
      function targetRect() {
        const { top, bottom, height, left, right } =
          target.getBoundingClientRect();
        return {
          top: top - offset,
          bottom: bottom - offset,
          height,
          left,
          right,
        };
      }
      let rect = targetRect();
      const reserve = height + 2 * margin;
      const above = rect.top > h - rect.bottom;
      const minTop = above ? reserve : margin;
      const maxBottom = above ? h - margin : h - reserve;
      const top = Math.max(minTop, Math.min(rect.top, maxBottom - rect.height));
      if (Math.abs(rect.top - top) > 1) {
        window.scrollBy({ top: rect.top - top, behavior: "instant" });
        rect = targetRect();
      }
      const hintAbove = rect.top > h - rect.bottom;
      const boxTop = hintAbove
        ? Math.max(margin, rect.top - height - margin)
        : Math.min(h - height - margin, rect.bottom + margin);
      box.style.top = boxTop + "px";
      const left = Math.max(6, rect.left - 5);
      const spotTop = Math.max(
        hintAbove ? boxTop + height + 5 : 6,
        rect.top - 5,
      );
      const spotBottom = Math.min(
        hintAbove ? h - 6 : boxTop - 5,
        rect.bottom + 5,
      );
      Object.assign(spot.style, {
        left: left + "px",
        top: spotTop + "px",
        width: Math.min(w - 6, rect.right + 5) - left + "px",
        height: Math.max(0, spotBottom - spotTop) + "px",
      });
    }
    function queue() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(place);
    }
    const observer = new ResizeObserver(queue);
    for (const el of [node, target, card, box]) observer.observe(el);
    window.addEventListener("scroll", queue);
    queue();
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", queue);
      cancelAnimationFrame(frame);
    };
  }, [step.target]);
  return (
    <dialog
      className="card-tour"
      ref={dialog}
      aria-label="Card tour"
      onCancel={(e) => {
        e.preventDefault();
        onMove(null);
      }}
    >
      <div ref={ring} className="tour-ring">
        {step.id === "meaning" && (
          <button aria-label="Show meaning" onClick={() => onMove(index + 1)} />
        )}
        {step.listen && (
          <button
            aria-label={playing ? "Stop audio" : "Play audio"}
            onClick={onPlay}
          />
        )}
      </div>
      <div className="tour-panel" ref={panel}>
        <div className="tour-intro" aria-live="polite" aria-atomic="true">
          <CatPortrait language={language} />
          <div>
            <small>
              Card tour · {index + 1} of {count}
            </small>
            <h2>{step.title}</h2>
          </div>
          <p>{step.body}</p>
        </div>
        <div className="tour-actions">
          <button onClick={() => onMove(null)}>Skip tour</button>
          {index > 0 && <button onClick={() => onMove(index - 1)}>Back</button>}
          <button
            ref={next}
            className="tour-next"
            onClick={() => onMove(index + 1)}
          >
            {index === count - 1 ? "Finish" : "Next"}
          </button>
        </div>
      </div>
    </dialog>
  );
}
