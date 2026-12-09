import { Flag, X } from "lucide-react";
import type { ReactNode } from "react";
import { useEffect, useRef } from "react";
export default function Dialog({
  children,
  busy,
  onClose,
  returnFocus,
  onReport,
}: {
  children: ReactNode;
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
    return () => {
      node.close();
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="modal"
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
