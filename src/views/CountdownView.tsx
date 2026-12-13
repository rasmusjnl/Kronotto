import { type Settings } from "../workout/workout";
import { formatTime } from "../utils/format-time";
import { modeNames } from "../workout/workout-display";
import "./CountdownView.css";

type CountdownViewProps = {
  mode: Settings["mode"];
  remainingMs: number;
  onSkip: () => void;
  onCancel: () => void;
};

export function CountdownView({ mode, remainingMs, onSkip, onCancel }: CountdownViewProps) {
  return (
    <section className="workout countdown">
      <span className="mode-name">{modeNames[mode]}</span>
      <h1>Get ready</h1>
      <button type="button" className="clock countdown-clock" onClick={onSkip}>
        <span role="timer">{formatTime(remainingMs, "up")}</span>
        <span className="countdown-clock-label">Skip countdown</span>
      </button>
      <footer className="actions">
        <button type="button" onClick={onCancel}>
          Cancel
        </button>
      </footer>
    </section>
  );
}
