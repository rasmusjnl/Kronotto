import { useEffect, useId, useRef, useState } from "react";
import "./MoreMenu.css";

export function MoreMenu({ onHistory }: { onHistory: () => void }) {
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    function dismissOnOutsideTap(event: PointerEvent) {
      if (event.target instanceof Node && !menu.current?.contains(event.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", dismissOnOutsideTap);
    return () => document.removeEventListener("pointerdown", dismissOnOutsideTap);
  }, [open]);

  return (
    <div
      className="more-menu"
      ref={menu}
      onKeyDown={(event) => {
        if (!open || event.key !== "Escape") return;
        setOpen(false);
        button.current?.focus();
      }}
    >
      <button
        ref={button}
        className="more-button"
        type="button"
        aria-label="More"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(!open)}
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <circle cx="12" cy="5" r="1.5" />
          <circle cx="12" cy="12" r="1.5" />
          <circle cx="12" cy="19" r="1.5" />
        </svg>
      </button>
      <div className="more-panel" id={panelId} hidden={!open}>
        <button type="button" onClick={onHistory}>
          History
        </button>
      </div>
    </div>
  );
}
