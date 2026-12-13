import { useEffect, useId, useRef, useState } from "react";
import { InstallGuide } from "./InstallGuide";
import { type Preparation } from "../offline/offline-status";
import "./OfflineIndicator.css";

const descriptions: Record<Preparation, { label: string; explanation: string }> = {
  pending: {
    label: "Preparing for offline use",
    explanation: "Kronotto is preparing to work offline.",
  },
  ready: {
    label: "Offline ready",
    explanation: "Ready to open and run workouts offline.",
  },
  failed: {
    label: "Offline unavailable",
    explanation: "Offline setup couldn’t finish. Open Kronotto online and try again.",
  },
};

export function OfflineIndicator({ state }: { state: Preparation }) {
  const [expanded, setExpanded] = useState(false);
  const disclosure = useRef<HTMLDivElement>(null);
  const phone = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const explanationId = useId();
  const { label, explanation } = descriptions[state];

  useEffect(() => {
    if (!expanded) return;
    function dismissOnOutsideTap(event: PointerEvent) {
      if (event.target instanceof Node && !disclosure.current?.contains(event.target)) {
        setExpanded(false);
      }
    }
    function dismissOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (event.target instanceof Element && event.target.closest("dialog")) return;
      setExpanded(false);
      if (disclosure.current?.contains(document.activeElement)) phone.current?.focus();
    }
    document.addEventListener("pointerdown", dismissOnOutsideTap);
    document.addEventListener("keydown", dismissOnEscape);
    return () => {
      document.removeEventListener("pointerdown", dismissOnOutsideTap);
      document.removeEventListener("keydown", dismissOnEscape);
    };
  }, [expanded]);

  return (
    <div className="offline-indicator" ref={disclosure}>
      <button
        ref={phone}
        className="offline-button"
        type="button"
        data-preparation={state}
        aria-label={label}
        aria-expanded={expanded}
        aria-controls={panelId}
        aria-describedby={expanded ? explanationId : undefined}
        onClick={() => setExpanded(!expanded)}
      >
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
          <g
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="5" y="2" width="14" height="20" rx="3" />
            {state === "ready" && <path d="m8.5 12 2.3 2.3 4.7-4.7" />}
            {state === "failed" && <path d="M12 8.5v4" />}
          </g>
          {state === "pending" && (
            <g fill="currentColor">
              <circle cx="8.75" cy="12" r="0.9" />
              <circle cx="12" cy="12" r="0.9" />
              <circle cx="15.25" cy="12" r="0.9" />
            </g>
          )}
          {state === "failed" && <circle cx="12" cy="15.5" r="1" fill="currentColor" />}
        </svg>
      </button>
      <div className="offline-panel" id={panelId} hidden={!expanded}>
        <p id={explanationId} role="status">
          {explanation}
        </p>
        <InstallGuide />
      </div>
    </div>
  );
}
