import { type Settings, type WorkoutView } from "../workout/workout";
import { formatTime } from "../utils/format-time";
import { modeNames, roundCount } from "../workout/workout-display";

type WorkoutResultViewProps = {
  mode: Settings["mode"];
  view: Extract<WorkoutView, { status: "result" }>;
  onRepeat: () => void;
  onDone: () => void;
};

export function WorkoutResultView({ mode, view, onRepeat, onDone }: WorkoutResultViewProps) {
  return (
    <section className="workout result">
      <span className="mode-name">{modeNames[mode]}</span>
      <h1>{view.outcome}</h1>
      <p className="clock">{formatTime(view.elapsedMs)}</p>
      {mode === "amrap" && <p>{roundCount(view.rounds)}</p>}
      <footer className="actions">
        <button className="primary" type="button" onClick={onRepeat}>
          Repeat workout
        </button>
        <button type="button" onClick={onDone}>
          Done
        </button>
      </footer>
    </section>
  );
}
