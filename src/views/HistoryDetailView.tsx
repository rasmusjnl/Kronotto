import { useState } from "react";
import { BackButton } from "../components/BackButton";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { ResultDate } from "../components/ResultDate";
import { type SavedResult, type Settings } from "../workout/workout";
import { formatTime } from "../utils/format-time";
import { modeNames, roundCount } from "../workout/workout-display";
import "./HistoryDetailView.css";

type HistoryDetailViewProps = {
  selected: SavedResult;
  onBack: () => void;
  onDone: () => void;
  onRepeat: (settings: Settings) => void;
  onDelete: (id: string) => Promise<boolean>;
};

function settingsDetails(settings: Settings): [string, string | number][] {
  switch (settings.mode) {
    case "amrap":
      return [["Duration", formatTime(settings.duration * 1_000)]];
    case "forTime":
      return [["Time cap", settings.cap === null ? "No cap" : formatTime(settings.cap * 1_000)]];
    case "emom":
      return [
        ["Interval length", formatTime(settings.interval * 1_000)],
        ["Intervals", settings.intervals],
      ];
    case "tabata":
      return [
        ["Work", `${settings.work} s`],
        ["Rest", `${settings.rest} s`],
        ["Rounds", settings.rounds],
      ];
  }
}

export function HistoryDetailView({
  selected,
  onBack,
  onDone,
  onRepeat,
  onDelete,
}: HistoryDetailViewProps) {
  const [confirming, setConfirming] = useState(false);
  const details = [
    ["Outcome", selected.outcome],
    ["Elapsed", formatTime(selected.elapsedMs)],
    ...settingsDetails(selected.settings),
    ...(selected.settings.mode === "amrap" ? [["AMRAP rounds", roundCount(selected.rounds)]] : []),
  ];
  return (
    <section className="history history-detail">
      <h1>{modeNames[selected.settings.mode]}</h1>
      <ResultDate finishedAtMs={selected.finishedAtMs} />
      <dl>
        {details.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <footer className="actions">
        <button className="primary" type="button" onClick={() => onRepeat(selected.settings)}>
          Repeat workout
        </button>
        <div className="action-row">
          <button type="button" onClick={onDone}>
            Done
          </button>
          <button className="danger" type="button" onClick={() => setConfirming(true)}>
            Delete result
          </button>
        </div>
        <BackButton onBack={onBack} />
      </footer>
      {confirming && (
        <ConfirmDialog
          title="Delete this result?"
          onCancel={() => setConfirming(false)}
          actions={
            <>
              <button type="button" onClick={() => setConfirming(false)}>
                Cancel
              </button>
              <button
                className="danger"
                type="button"
                onClick={async () => {
                  const removed = await onDelete(selected.id);
                  setConfirming(false);
                  if (removed) onBack();
                }}
              >
                Delete result
              </button>
            </>
          }
        >
          <p>The result will be removed from history.</p>
        </ConfirmDialog>
      )}
    </section>
  );
}
