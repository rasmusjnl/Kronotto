import { useEffect, useRef, useState } from "react";
import { Setup } from "./Setup";
import {
  canUseWorkoutAction,
  readWorkout,
  startWorkout,
  updateWorkout,
  type Settings,
  type Workout,
  type WorkoutAction,
} from "./workout";
import { useWorkoutAudio, useWorkoutWakeLock } from "./workout-device";

type Mode = Settings["mode"];
const initialSettings: Settings[] = [
  { mode: "amrap", duration: 600 },
  { mode: "forTime", cap: null },
  { mode: "emom", interval: 60, intervals: 10 },
  { mode: "tabata", work: 20, rest: 10, rounds: 8 },
];

const modeNames: Record<Mode, string> = {
  amrap: "AMRAP",
  forTime: "For Time",
  emom: "EMOM",
  tabata: "Tabata",
};

const modeDescriptions: Record<Mode, string> = {
  amrap: "Count rounds before time runs out",
  forTime: "Track how long it takes to finish",
  emom: "Repeat at a set interval",
  tabata: "Alternate work and rest",
};

function workoutTimeMs() {
  return performance.timeOrigin + performance.now();
}

function formatTime(milliseconds: number, round: "up" | "down" = "down") {
  const seconds =
    round === "up" ? Math.ceil(milliseconds / 1_000) : Math.floor(milliseconds / 1_000);
  return [Math.floor(seconds / 60), seconds % 60]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");
}

function roundCount(count: number) {
  return `${count} ${count === 1 ? "round" : "rounds"}`;
}

type ExitConfirmationProps = {
  discardOnly: boolean;
  elapsedMs: number;
  onContinue: () => void;
  onDiscard: () => void;
  onStop: () => void;
};

function ExitConfirmation({
  discardOnly,
  elapsedMs,
  onContinue,
  onDiscard,
  onStop,
}: ExitConfirmationProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="exit-title"
      onCancel={(event) => {
        event.preventDefault();
        onContinue();
      }}
    >
      <h2 id="exit-title">{discardOnly ? "Discard workout?" : "End workout?"}</h2>
      <p>
        Elapsed <strong>{formatTime(elapsedMs)}</strong>
      </p>
      <div className="dialog-actions">
        <button type="button" className="primary" onClick={onContinue}>
          Keep going
        </button>
        {!discardOnly && (
          <button type="button" onClick={onStop}>
            Save as stopped early
          </button>
        )}
        <button type="button" className="danger" onClick={onDiscard}>
          Discard workout
        </button>
      </div>
    </dialog>
  );
}

export function App() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [workout, setWorkout] = useState<Workout | null>(null);
  const [now, setNow] = useState(workoutTimeMs);
  const [muted, setMuted] = useState(false);
  const view = workout ? readWorkout(workout, now) : null;
  const ticking = view?.status === "countdown" || view?.status === "running";
  const can = (action: WorkoutAction) =>
    view && "phase" in view && canUseWorkoutAction(view, action);
  const unlockSound = useWorkoutAudio(view, muted);
  useWorkoutWakeLock(view !== null && view.status !== "result");

  useEffect(() => {
    if (!ticking) return;
    const tick = () => setNow(workoutTimeMs());
    const id = window.setInterval(tick, 50);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [ticking]);

  function goToPicker() {
    setWorkout(null);
    setSettings(null);
  }

  function start() {
    if (!settings) return;
    if (!muted) unlockSound();
    const time = workoutTimeMs();
    setNow(time);
    setWorkout(startWorkout(settings, time));
  }

  function act(action: WorkoutAction) {
    if (!muted && (action === "resume" || action === "keepGoing")) unlockSound();
    const time = workoutTimeMs();
    setNow(time);
    setWorkout((current) => current && updateWorkout(current, action, time));
  }

  return (
    <main className="app">
      <header className="topbar">
        <span className="wordmark">Kronotto</span>
        <button
          className="sound-toggle"
          type="button"
          aria-label="Mute workout sounds"
          aria-pressed={muted}
          onClick={() => {
            if (muted) unlockSound();
            setMuted(!muted);
          }}
        >
          Sound {muted ? "off" : "on"}
        </button>
      </header>
      {!settings ? (
        <section className="picker">
          <h1>Choose a workout</h1>
          <div className="mode-list">
            {initialSettings.map((initial) => (
              <button
                className="mode-card"
                key={initial.mode}
                type="button"
                onClick={() => setSettings(initial)}
              >
                <strong>{modeNames[initial.mode]}</strong>
                <span>{modeDescriptions[initial.mode]}</span>
              </button>
            ))}
          </div>
        </section>
      ) : !view ? (
        <>
          <button className="back" type="button" onClick={goToPicker}>
            All modes
          </button>
          <h1 className="setup-title">{modeNames[settings.mode]}</h1>
          <Setup settings={settings} onChange={setSettings} onStart={start} />
        </>
      ) : view.status === "result" ? (
        <section className="workout result">
          <span className="mode-name">{modeNames[settings.mode]}</span>
          <h1>{view.outcome}</h1>
          <p className="clock">{formatTime(view.elapsedMs)}</p>
          {settings.mode === "amrap" && <p>{roundCount(view.rounds)}</p>}
          <footer className="actions">
            <button className="primary" type="button" onClick={goToPicker}>
              Done
            </button>
          </footer>
        </section>
      ) : view.status === "countdown" ? (
        <section className="workout countdown">
          <span className="mode-name">{modeNames[settings.mode]}</span>
          <h1>Get ready</h1>
          <div className="clock" role="timer">
            {formatTime(view.remainingMs, "up")}
          </div>
          <footer className="actions">
            <button type="button" onClick={() => setWorkout(null)}>
              Cancel
            </button>
          </footer>
        </section>
      ) : (
        <section className={`workout ${view.status}`} data-phase={view.phase.kind}>
          <h1>{modeNames[settings.mode]}</h1>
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
          <div className="clock" role="timer">
            {settings.mode === "forTime"
              ? formatTime(view.elapsedMs)
              : formatTime(view.remainingMs ?? 0, "up")}
          </div>
          {settings.mode === "forTime" && view.remainingMs !== null && (
            <p className="secondary-time">
              Cap remaining <strong>{formatTime(view.remainingMs, "up")}</strong>
            </p>
          )}
          {settings.mode === "amrap" && <p className="round-count">{roundCount(view.rounds)}</p>}
          {view.status === "paused" && <p className="hold-label">Paused</p>}
          <footer className="actions" inert={view.status === "confirming"}>
            {can("addRound") && (
              <button className="primary" type="button" onClick={() => act("addRound")}>
                +1 round
              </button>
            )}
            {can("finish") && view.status === "running" && (
              <button className="primary" type="button" onClick={() => act("finish")}>
                Finish
              </button>
            )}
            <div className="action-row">
              {can("resume") && (
                <button className="primary" type="button" onClick={() => act("resume")}>
                  Resume
                </button>
              )}
              {can("pause") && (
                <button
                  className={can("finish") || can("addRound") ? undefined : "primary"}
                  type="button"
                  onClick={() => act("pause")}
                >
                  Pause
                </button>
              )}
              {can("addRound") && (
                <button type="button" disabled={!can("undoRound")} onClick={() => act("undoRound")}>
                  Undo
                </button>
              )}
              {can("finish") && view.status === "paused" && (
                <button type="button" onClick={() => act("finish")}>
                  Finish
                </button>
              )}
              {can("requestExit") && (
                <button type="button" onClick={() => act("requestExit")}>
                  {settings.mode === "forTime" ? "Discard" : "End workout"}
                </button>
              )}
            </div>
          </footer>
          {view.status === "confirming" && (
            <ExitConfirmation
              discardOnly={!can("stopEarly")}
              elapsedMs={view.elapsedMs}
              onContinue={() => act("keepGoing")}
              onDiscard={goToPicker}
              onStop={() => act("stopEarly")}
            />
          )}
        </section>
      )}
    </main>
  );
}
