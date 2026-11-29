import { useEffect, useState } from "react";
import { ConfirmDialog } from "./ConfirmDialog";
import { type SavedResult, type Settings } from "./workout";
import { formatTime, modeNames, roundCount } from "./workout-display";

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

type HistoryProps = {
  revision: number;
  load: () => Promise<SavedResult[] | undefined>;
  onBack: () => void;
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

function ResultDate({ finishedAtMs }: { finishedAtMs: number }) {
  return (
    <time dateTime={new Date(finishedAtMs).toISOString()}>{dateFormat.format(finishedAtMs)}</time>
  );
}

export function History({ revision, load, onBack, onRepeat, onDelete }: HistoryProps) {
  const [entries, setEntries] = useState<SavedResult[]>();
  const [selectedId, setSelectedId] = useState<string>();
  const [confirming, setConfirming] = useState(false);
  const selected = entries?.find(({ id }) => id === selectedId);
  useEffect(() => {
    let disposed = false;
    void load().then((results) => {
      if (!disposed && results) setEntries(results);
    });
    return () => {
      disposed = true;
    };
  }, [load, revision]);

  if (selected) {
    const details = [
      ["Outcome", selected.outcome],
      ["Elapsed", formatTime(selected.elapsedMs)],
      ...settingsDetails(selected.settings),
      ...(selected.settings.mode === "amrap"
        ? [["AMRAP rounds", roundCount(selected.rounds)]]
        : []),
    ];
    return (
      <section className="history history-detail">
        <button className="back" type="button" onClick={() => setSelectedId(undefined)}>
          History
        </button>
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
          <button type="button" onClick={onBack}>
            Done
          </button>
          <button className="danger" type="button" onClick={() => setConfirming(true)}>
            Delete result
          </button>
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
                    if (removed) setSelectedId(undefined);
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

  return (
    <section className="history">
      <button className="back" type="button" onClick={onBack}>
        All modes
      </button>
      <h1>History</h1>
      {!entries ? (
        <p role="status">Loading history…</p>
      ) : entries.length === 0 ? (
        <p className="history-empty">No saved workouts yet.</p>
      ) : (
        <ul className="history-list" aria-label="Saved workouts" role="list">
          {entries.map((entry) => (
            <li key={entry.id}>
              <button
                className="history-item"
                type="button"
                onClick={() => {
                  setSelectedId(entry.id);
                  setConfirming(false);
                }}
              >
                <strong>{modeNames[entry.settings.mode]}</strong>
                <span>{entry.outcome}</span>
                <ResultDate finishedAtMs={entry.finishedAtMs} />
                <span className="history-metric">
                  {entry.settings.mode === "amrap"
                    ? roundCount(entry.rounds)
                    : formatTime(entry.elapsedMs)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
