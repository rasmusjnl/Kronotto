import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { ConfirmDialog } from "./components/ConfirmDialog";
import { History } from "./views/History";
import { MoreMenu } from "./components/MoreMenu";
import { offlineStatus } from "./offline/offline-status";
import { OfflineIndicator } from "./components/OfflineIndicator";
import { Setup } from "./views/SetupView";
import { useForegroundAnimation } from "./hooks/useForegroundAnimation";
import { useOfflinePreparation } from "./hooks/useOfflinePreparation";
import { useWorkoutSession } from "./hooks/useWorkoutSession";
import { canUseWorkoutAction, type Settings, type WorkoutAction } from "./workout/workout";
import { useWorkoutAudio, useWorkoutClockAccent, useWorkoutWakeLock } from "./hooks/workout-device";
import { formatTime, modeNames, roundCount } from "./workout/workout-display";

type Mode = Settings["mode"];
const defaultSettings = {
  amrap: { mode: "amrap", duration: 600 },
  forTime: { mode: "forTime", cap: 600 },
  emom: { mode: "emom", interval: 60, intervals: 10 },
  tabata: { mode: "tabata", work: 20, rest: 10, rounds: 8 },
} satisfies Record<Mode, Settings>;

function hasDefaultSettings(settings: Settings): boolean {
  switch (settings.mode) {
    case "amrap":
      return settings.duration === defaultSettings.amrap.duration;
    case "forTime":
      return settings.cap === defaultSettings.forTime.cap;
    case "emom":
      return (
        settings.interval === defaultSettings.emom.interval &&
        settings.intervals === defaultSettings.emom.intervals
      );
    case "tabata":
      return (
        settings.work === defaultSettings.tabata.work &&
        settings.rest === defaultSettings.tabata.rest &&
        settings.rounds === defaultSettings.tabata.rounds
      );
  }
}

function setupModeFromHistory(state: unknown): Mode | null {
  if (!state || typeof state !== "object" || !("kronottoSetup" in state)) return null;
  const { kronottoSetup } = state;
  return Object.values(defaultSettings).find(({ mode }) => mode === kronottoSetup)?.mode ?? null;
}

type HistoryRoute = { kronottoHistory: true; resultId?: string };
type PendingNavigation = "picker" | "back" | { repeat: Settings };

function historyRouteFromState(state: unknown): HistoryRoute | null {
  if (!state || typeof state !== "object" || !("kronottoHistory" in state)) return null;
  if (state.kronottoHistory !== true) return null;
  const resultId = "resultId" in state ? state.resultId : undefined;
  return { kronottoHistory: true, resultId: typeof resultId === "string" ? resultId : undefined };
}

const modeDescriptions: Record<Mode, string> = {
  amrap: "Count rounds before time runs out",
  forTime: "Track how long it takes to finish",
  emom: "Repeat at a set interval",
  tabata: "Alternate work and rest",
};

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
  return (
    <ConfirmDialog
      title={discardOnly ? "Discard workout?" : "End workout?"}
      onCancel={onContinue}
      actions={
        <>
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
        </>
      }
    >
      <p>
        Elapsed <strong>{formatTime(elapsedMs)}</strong>
      </p>
    </ConfirmDialog>
  );
}

export function App() {
  const [draft, setDraft] = useState<Settings | null>(null);
  const [resetCount, setResetCount] = useState(0);
  const [roundChange, setRoundChange] = useState<{ id: string; foregroundMs: number } | null>(null);
  const [setupMode, setSetupMode] = useState(() => setupModeFromHistory(window.history.state));
  const [historyRoute, setHistoryRoute] = useState(() =>
    historyRouteFromState(window.history.state),
  );
  const pendingNavigation = useRef<PendingNavigation | null>(null);
  const setupHeading = useRef<HTMLHeadingElement>(null);
  const session = useWorkoutSession();
  const { snapshot, view, error, act, foregroundSinceMs } = session;
  const offline = offlineStatus(
    useOfflinePreparation(),
    error ? "failed" : snapshot ? "ready" : "pending",
  );
  const active = snapshot?.active;
  const result = snapshot?.result;
  const selectedSettings = setupMode
    ? (snapshot?.lastSettings[setupMode] ?? defaultSettings[setupMode])
    : undefined;
  const settings =
    active?.workout.settings ??
    result?.settings ??
    draft ??
    snapshot?.recoveredSetup ??
    selectedSettings;
  const muted = snapshot?.muted ?? false;
  const can = (action: WorkoutAction) =>
    view && "phase" in view && canUseWorkoutAction(view, action);
  const unlockSound = useWorkoutAudio(view, muted);
  const clock = useWorkoutClockAccent(view, active, session.nowMs, foregroundSinceMs);
  const { target: roundCountElement, play: highlightRoundCount } =
    useForegroundAnimation<HTMLParagraphElement>(360);
  const historyScreen = historyRoute?.resultId ? "history-detail" : "history-list";
  const navigationScreen =
    snapshot && !view ? (historyRoute ? historyScreen : settings ? "setup" : "picker") : null;
  const previousScreen = useRef<typeof navigationScreen>(null);
  const {
    target: navigationElement,
    play: animateNavigation,
    stop: stopNavigationAnimation,
  } = useForegroundAnimation<HTMLDivElement>(250);
  const activeId = active?.id;
  useWorkoutWakeLock(view !== null && view.status !== "result");

  useLayoutEffect(() => {
    const previous = previousScreen.current;
    previousScreen.current = navigationScreen;
    if (!navigationScreen) {
      stopNavigationAnimation();
    } else if (previous && previous !== navigationScreen) {
      const goingBack =
        navigationScreen === "picker" ||
        (previous === "history-detail" && navigationScreen === "history-list");
      const offset = goingBack ? -16 : 16;
      animateNavigation({
        opacity: [0.55, 1],
        transform: [`translateX(${offset}px)`, "translateX(0)"],
      });
    }
  }, [animateNavigation, navigationScreen, stopNavigationAnimation]);

  useEffect(() => {
    if (roundChange?.id === activeId && roundChange?.foregroundMs === foregroundSinceMs.current)
      highlightRoundCount({ color: ["var(--lime)", "var(--muted)"] });
  }, [activeId, foregroundSinceMs, highlightRoundCount, roundChange]);

  const onNavigation = useEffectEvent((event: PopStateEvent) => {
    const pending = pendingNavigation.current;
    pendingNavigation.current = null;
    if (pending === "picker") {
      showPicker();
      return;
    }
    const nextMode = setupModeFromHistory(event.state);
    const nextHistoryRoute = historyRouteFromState(event.state);
    setSetupMode(nextMode);
    setHistoryRoute(nextHistoryRoute);
    if (pending && typeof pending === "object") {
      setDraft(pending.repeat);
      return;
    }
    if (view || (!setupMode && !nextMode && !historyRoute && !nextHistoryRoute)) return;
    setDraft(null);
    if (!nextMode && !nextHistoryRoute && snapshot?.recoveredSetup)
      void session.dismissRecoveredSetup();
  });

  useEffect(() => {
    function onPopState(event: PopStateEvent) {
      onNavigation(event);
    }
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  function selectMode(mode: Mode) {
    window.history.pushState({ kronottoSetup: mode }, "");
    setSetupMode(mode);
  }

  function openHistory(resultId?: string) {
    const route: HistoryRoute = { kronottoHistory: true, resultId };
    window.history.pushState(route, "");
    setHistoryRoute(route);
  }

  function navigateBack(action: PendingNavigation, steps = 1) {
    if (pendingNavigation.current) return;
    pendingNavigation.current = action;
    window.history.go(-steps);
  }

  function showPicker() {
    setSetupMode(null);
    setDraft(null);
    setHistoryRoute(null);
    if (result) void session.dismissResult(result.id);
    else if (snapshot?.recoveredSetup) void session.dismissRecoveredSetup();
  }

  function goToPicker() {
    if (historyRoute) {
      navigateBack("picker", historyRoute.resultId ? 2 : 1);
    } else if (setupMode && setupModeFromHistory(window.history.state)) {
      navigateBack("picker");
    } else {
      showPicker();
    }
  }

  function repeat(settings: Settings) {
    if (historyRoute?.resultId) {
      navigateBack({ repeat: settings }, 2);
      return;
    }
    setDraft(settings);
    if (result) void session.dismissResult(result.id);
  }

  function start() {
    if (!settings) return;
    if (!muted) unlockSound();
    void session.start(settings);
  }

  async function logRound(action: "addRound" | "undoRound") {
    const foregroundMs = foregroundSinceMs.current;
    const mutation = await act(action);
    const id = mutation?.snapshot.active?.id;
    if (id && mutation.changed) setRoundChange({ id, foregroundMs });
  }

  function discard(status: "countdown" | "confirming") {
    if (!active) return;
    void session.discard(status).then((removed) => {
      if (!removed) return;
      if (status === "countdown") setDraft(active.workout.settings);
      else goToPicker();
    });
  }

  return (
    <main className="app">
      <header className="topbar">
        <span className="wordmark">Kronotto</span>
        <div className="header-controls">
          <button
            className="sound-toggle"
            type="button"
            aria-label="Mute workout sounds"
            aria-pressed={muted}
            disabled={!snapshot}
            onClick={() => {
              if (muted) unlockSound();
              void session.setMuted(!muted);
            }}
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 9h4l5-4v14l-5-4H3z" />
              {muted ? (
                <path d="m16 9.5 5 5m0-5-5 5" />
              ) : (
                <path d="M16 9a4.25 4.25 0 0 1 0 6m2-8a7.1 7.1 0 0 1 0 10" />
              )}
            </svg>
          </button>
          {snapshot && !settings && !historyRoute && (
            <>
              <OfflineIndicator state={offline} />
              <MoreMenu onHistory={() => openHistory()} />
            </>
          )}
        </div>
      </header>
      {error && <p role="alert">Couldn’t access workout storage. Reload to try again.</p>}
      {!snapshot ? (
        !error && <p role="status">Loading workouts…</p>
      ) : !view || !settings ? (
        <div className="navigation-screen" ref={navigationElement}>
          {historyRoute ? (
            <History
              revision={snapshot.revision}
              load={session.loadHistory}
              selectedId={historyRoute.resultId}
              onSelect={openHistory}
              onBack={() => {
                const current = historyRouteFromState(window.history.state);
                if (current && current.resultId === historyRoute.resultId) navigateBack("back");
              }}
              onDone={goToPicker}
              onRepeat={repeat}
              onDelete={session.deleteResult}
            />
          ) : settings ? (
            <>
              <div className="setup-header">
                <h1 ref={setupHeading} tabIndex={-1}>
                  {modeNames[settings.mode]}
                </h1>
                {!hasDefaultSettings(settings) && (
                  <button
                    type="button"
                    className="setup-reset"
                    onClick={(event) => {
                      if (event.currentTarget === document.activeElement) {
                        setupHeading.current?.focus();
                      }
                      setDraft(defaultSettings[settings.mode]);
                      setResetCount((count) => count + 1);
                    }}
                  >
                    Reset to defaults
                  </button>
                )}
              </div>
              <Setup
                key={resetCount}
                settings={settings}
                defaultTimeCap={defaultSettings.forTime.cap}
                onChange={(update) => setDraft((current) => update(current ?? settings))}
                onBack={goToPicker}
                onStart={start}
              />
            </>
          ) : (
            <section className="picker">
              <h1>Choose a workout</h1>
              <div className="mode-list">
                {Object.values(defaultSettings).map((initial) => (
                  <button
                    className="mode-card"
                    key={initial.mode}
                    type="button"
                    onClick={() => selectMode(initial.mode)}
                  >
                    <strong>{modeNames[initial.mode]}</strong>
                    <span>{modeDescriptions[initial.mode]}</span>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      ) : view.status === "result" ? (
        result ? (
          <section className="workout result">
            <span className="mode-name">{modeNames[settings.mode]}</span>
            <h1>{view.outcome}</h1>
            <p className="clock">{formatTime(view.elapsedMs)}</p>
            {settings.mode === "amrap" && <p>{roundCount(view.rounds)}</p>}
            <footer className="actions">
              <button className="primary" type="button" onClick={() => repeat(result.settings)}>
                Repeat workout
              </button>
              <button type="button" onClick={goToPicker}>
                Done
              </button>
            </footer>
          </section>
        ) : (
          <p role="status">Saving result…</p>
        )
      ) : view.status === "countdown" ? (
        <section className="workout countdown">
          <span className="mode-name">{modeNames[settings.mode]}</span>
          <h1>Get ready</h1>
          <button type="button" className="clock countdown-clock" onClick={session.skipCountdown}>
            <span role="timer">{formatTime(view.remainingMs, "up")}</span>
            <span className="countdown-clock-label">Skip countdown</span>
          </button>
          <footer className="actions">
            <button type="button" onClick={() => discard("countdown")}>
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
          <div className="clock" role="timer" ref={clock}>
            {settings.mode === "forTime"
              ? formatTime(view.elapsedMs)
              : formatTime(view.remainingMs ?? 0, "up")}
          </div>
          {settings.mode === "forTime" && view.remainingMs !== null && (
            <p className="secondary-time">
              Cap remaining <strong>{formatTime(view.remainingMs, "up")}</strong>
            </p>
          )}
          {settings.mode === "amrap" && (
            <p className="round-count" ref={roundCountElement}>
              {roundCount(view.rounds)}
            </p>
          )}
          {view.status === "paused" && <p className="hold-label">Paused</p>}
          <footer className="actions" inert={view.status === "confirming"}>
            {can("addRound") && (
              <button className="primary" type="button" onClick={() => void logRound("addRound")}>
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
                <button
                  type="button"
                  disabled={!can("undoRound")}
                  onClick={() => void logRound("undoRound")}
                >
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
              key={active?.confirmation}
              discardOnly={!can("stopEarly")}
              elapsedMs={view.elapsedMs}
              onContinue={() => act("keepGoing")}
              onDiscard={() => discard("confirming")}
              onStop={() => act("stopEarly")}
            />
          )}
        </section>
      )}
    </main>
  );
}
