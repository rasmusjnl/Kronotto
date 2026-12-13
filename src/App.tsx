import "./App.css";

import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { ActiveWorkoutView } from "./views/ActiveWorkoutView";
import { CountdownView } from "./views/CountdownView";
import { History } from "./views/History";
import { MoreMenu } from "./components/MoreMenu";
import { offlineStatus } from "./offline/offline-status";
import { OfflineIndicator } from "./components/OfflineIndicator";
import { SetupView } from "./views/SetupView";
import { WorkoutPickerView } from "./views/WorkoutPickerView";
import { defaultSettings } from "./workout/workout-defaults";
import { useForegroundAnimation } from "./hooks/useForegroundAnimation";
import { useOfflinePreparation } from "./hooks/useOfflinePreparation";
import { useWorkoutSession } from "./hooks/useWorkoutSession";
import { type Settings, type WorkoutMode } from "./workout/workout";
import { useWorkoutAudio } from "./hooks/useWorkoutAudio";
import { useWorkoutClockAccent } from "./hooks/useWorkoutClockAccent";
import { useWorkoutWakeLock } from "./hooks/useWorkoutWakeLock";
import { WorkoutResultView } from "./views/WorkoutResultView";

function setupModeFromHistory(state: unknown): WorkoutMode | null {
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

export function App() {
  const [draft, setDraft] = useState<Settings | null>(null);
  const [roundChange, setRoundChange] = useState<{ id: string; foregroundMs: number } | null>(null);
  const [setupMode, setSetupMode] = useState(() => setupModeFromHistory(window.history.state));
  const [historyRoute, setHistoryRoute] = useState(() =>
    historyRouteFromState(window.history.state),
  );
  const pendingNavigation = useRef<PendingNavigation | null>(null);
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

  function selectMode(mode: WorkoutMode) {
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
            <SetupView
              settings={settings}
              onChange={(update) => setDraft((current) => update(current ?? settings))}
              onBack={goToPicker}
              onStart={start}
            />
          ) : (
            <WorkoutPickerView onSelect={selectMode} />
          )}
        </div>
      ) : view.status === "result" ? (
        result ? (
          <WorkoutResultView
            mode={settings.mode}
            view={view}
            onRepeat={() => repeat(result.settings)}
            onDone={goToPicker}
          />
        ) : (
          <p role="status">Saving result…</p>
        )
      ) : view.status === "countdown" ? (
        <CountdownView
          mode={settings.mode}
          remainingMs={view.remainingMs}
          onSkip={session.skipCountdown}
          onCancel={() => discard("countdown")}
        />
      ) : (
        <ActiveWorkoutView
          mode={settings.mode}
          view={view}
          confirmation={active?.confirmation}
          clockElement={clock}
          roundCountElement={roundCountElement}
          onAction={(action) => {
            if (action === "addRound" || action === "undoRound") void logRound(action);
            else void act(action);
          }}
          onDiscard={() => discard("confirming")}
        />
      )}
    </main>
  );
}
