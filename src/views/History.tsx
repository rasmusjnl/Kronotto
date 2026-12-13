import { useEffect, useState } from "react";
import { type SavedResult, type Settings } from "../workout/workout";
import { HistoryDetailView } from "./HistoryDetailView";
import { HistoryListView } from "./HistoryListView";
import "./History.css";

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
      <HistoryDetailView
        key={selected.id}
        selected={selected}
        onBack={onBack}
        onDone={onDone}
        onRepeat={onRepeat}
        onDelete={onDelete}
      />
    );
  }

  return <HistoryListView entries={entries} onSelect={onSelect} onBack={onBack} />;
}
