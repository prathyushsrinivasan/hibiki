import { Flag, X } from "lucide-react";
import type { ReactNode } from "react";
import { useEffect, useRef } from "react";
export default function Dialog({
  children,
  className = "",
  busy,
  onClose,
  returnFocus,
  onReport,
}: {
  children: ReactNode;
  className?: string;
  busy: boolean;
  onClose: () => void;
  returnFocus?: HTMLElement | null;
  onReport?: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const previous =
      returnFocus ?? (document.activeElement as HTMLElement | null);
    const node = ref.current!;
    const overflow = document.body.style.overflow;
    node.showModal();
    document.body.style.overflow = "hidden";
    const viewport = window.visualViewport;
    const resize = () => {
      node.style.setProperty(
        "--dialog-height",
        `${viewport?.height ?? innerHeight}px`,
      );
      node.style.setProperty("--dialog-top", `${viewport?.offsetTop ?? 0}px`);
    };
    resize();
    viewport?.addEventListener("resize", resize);
    viewport?.addEventListener("scroll", resize);
    return () => {
      viewport?.removeEventListener("resize", resize);
      viewport?.removeEventListener("scroll", resize);
      node.close();
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={`modal ${className}`.trim()}
      aria-labelledby="modal-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
      onClick={(event) => {
        if (event.target !== event.currentTarget || busy) return;
        const rect = event.currentTarget.getBoundingClientRect();
        if (
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom
        )
          onClose();
      }}
    >
      <button
        className="modal-close icon-button"
        disabled={busy}
        aria-label="Close dialog"
        onClick={onClose}
      >
        <X size={21} />
      </button>
      {children}
      {onReport && (
        <button
          className="learning-link dialog-report"
          disabled={busy}
          onClick={onReport}
        >
          <Flag size={17} /> Report an issue on this page
        </button>
      )}
    </dialog>
  );
}
