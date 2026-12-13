import { type RefObject } from "react";
import { ExitConfirmation } from "../components/ExitConfirmation";
import {
  canUseWorkoutAction,
  type ActiveWorkoutView as ActiveWorkoutState,
  type Settings,
  type WorkoutAction,
} from "../workout/workout";
import { formatTime } from "../utils/format-time";
import { modeNames, roundCount } from "../workout/workout-display";
import "./ActiveWorkoutView.css";

type ActiveWorkoutViewProps = {
  mode: Settings["mode"];
  view: ActiveWorkoutState;
  confirmation?: number;
  clockElement: RefObject<HTMLDivElement | null>;
  roundCountElement: RefObject<HTMLParagraphElement | null>;
  onAction: (action: WorkoutAction) => void;
  onDiscard: () => void;
};

export function ActiveWorkoutView({
  mode,
  view,
  confirmation,
  clockElement,
  roundCountElement,
  onAction,
  onDiscard,
}: ActiveWorkoutViewProps) {
  const can = (action: WorkoutAction) => canUseWorkoutAction(view, action);

  return (
    <section className={`workout ${view.status}`} data-phase={view.phase.kind}>
      <h1>{modeNames[mode]}</h1>
      {view.phase.kind === "interval" && (
        <p className="phase" aria-live="polite">
          Interval {view.phase.index} of {view.phase.count}
        </p>
      )}
      {(view.phase.kind === "work" || view.phase.kind === "rest") && (
        <div className="phase phase-stack" aria-live="polite">
          <strong>{view.phase.kind === "work" ? "Work" : "Rest"}</strong>
          <span>
            Round {view.phase.index} of {view.phase.count}
          </span>
        </div>
      )}
      <div className="clock" role="timer" ref={clockElement}>
        {mode === "forTime" ? formatTime(view.elapsedMs) : formatTime(view.remainingMs ?? 0, "up")}
      </div>
      {mode === "forTime" && view.remainingMs !== null && (
        <p className="secondary-time">
          Cap remaining <strong>{formatTime(view.remainingMs, "up")}</strong>
        </p>
      )}
      {mode === "amrap" && (
        <p className="round-count" ref={roundCountElement}>
          {roundCount(view.rounds)}
        </p>
      )}
      {view.status === "paused" && <p className="hold-label">Paused</p>}
      <footer className="actions" inert={view.status === "confirming"}>
        {can("addRound") && (
          <button className="primary" type="button" onClick={() => onAction("addRound")}>
            +1 round
          </button>
        )}
        {can("finish") && view.status === "running" && (
          <button className="primary" type="button" onClick={() => onAction("finish")}>
            Finish
          </button>
        )}
        <div className="action-row">
          {can("resume") && (
            <button className="primary" type="button" onClick={() => onAction("resume")}>
              Resume
            </button>
          )}
          {can("pause") && (
            <button
              className={can("finish") || can("addRound") ? undefined : "primary"}
              type="button"
              onClick={() => onAction("pause")}
            >
              Pause
            </button>
          )}
          {can("addRound") && (
            <button
              type="button"
              disabled={!can("undoRound")}
              onClick={() => onAction("undoRound")}
            >
              Undo
            </button>
          )}
          {can("finish") && view.status === "paused" && (
            <button type="button" onClick={() => onAction("finish")}>
              Finish
            </button>
          )}
          {can("requestExit") && (
            <button type="button" onClick={() => onAction("requestExit")}>
              {mode === "forTime" ? "Discard" : "End workout"}
            </button>
          )}
        </div>
      </footer>
      {view.status === "confirming" && (
        <ExitConfirmation
          key={confirmation}
          discardOnly={!can("stopEarly")}
          elapsedMs={view.elapsedMs}
          onContinue={() => onAction("keepGoing")}
          onDiscard={onDiscard}
          onStop={() => onAction("stopEarly")}
        />
      )}
    </section>
  );
}
