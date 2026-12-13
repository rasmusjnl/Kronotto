import { useEffect, useState } from "react";
import { BackButton } from "../components/BackButton";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { type SavedResult, type Settings } from "../workout/workout";
import { formatTime, modeNames, roundCount } from "../workout/workout-display";

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

type HistoryProps = {
  revision: number;
  load: () => Promise<SavedResult[] | undefined>;
  selectedId?: string;
  onSelect: (id: string) => void;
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

function ResultDate({ finishedAtMs }: { finishedAtMs: number }) {
  return (
    <time dateTime={new Date(finishedAtMs).toISOString()}>{dateFormat.format(finishedAtMs)}</time>
  );
}

function HistoryDetail({
  selected,
  onBack,
  onDone,
  onRepeat,
  onDelete,
}: Pick<HistoryProps, "onBack" | "onDone" | "onRepeat" | "onDelete"> & { selected: SavedResult }) {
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

export function History({
  revision,
  load,
  selectedId,
  onSelect,
  onBack,
  onDone,
  onRepeat,
  onDelete,
}: HistoryProps) {
  const [entries, setEntries] = useState<SavedResult[]>();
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

  useEffect(() => {
    if (selectedId && entries && !selected) onBack();
  }, [entries, onBack, selected, selectedId]);

  if (selected) {
    return (
      <HistoryDetail
        key={selected.id}
        selected={selected}
        onBack={onBack}
        onDone={onDone}
        onRepeat={onRepeat}
        onDelete={onDelete}
      />
    );
  }

  return (
    <section className="history">
      <h1>History</h1>
      {!entries ? (
        <p role="status">Loading history…</p>
      ) : entries.length === 0 ? (
        <p className="history-empty">No saved workouts yet.</p>
      ) : (
        <ul className="history-list" aria-label="Saved workouts" role="list">
          {entries.map((entry) => (
            <li key={entry.id}>
              <button className="history-item" type="button" onClick={() => onSelect(entry.id)}>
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
      <footer className="actions history-actions">
        <BackButton onBack={onBack} />
      </footer>
    </section>
  );
}
