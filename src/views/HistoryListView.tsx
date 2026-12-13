import { BackButton } from "../components/BackButton";
import { ResultDate } from "../components/ResultDate";
import { type SavedResult } from "../workout/workout";
import { formatTime } from "../utils/format-time";
import { modeNames, roundCount } from "../workout/workout-display";
import "./HistoryListView.css";

type HistoryListViewProps = {
  entries?: SavedResult[];
  onSelect: (id: string) => void;
  onBack: () => void;
};

export function HistoryListView({ entries, onSelect, onBack }: HistoryListViewProps) {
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
