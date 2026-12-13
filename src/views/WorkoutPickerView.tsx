import { type Settings } from "../workout/workout";
import { defaultSettings } from "../workout/workout-defaults";
import { modeNames } from "../workout/workout-display";
import "./WorkoutPickerView.css";

type Mode = Settings["mode"];

const modeDescriptions: Record<Mode, string> = {
  amrap: "Count rounds before time runs out",
  forTime: "Track how long it takes to finish",
  emom: "Repeat at a set interval",
  tabata: "Alternate work and rest",
};

export function WorkoutPickerView({ onSelect }: { onSelect: (mode: Mode) => void }) {
  return (
    <section className="picker">
      <h1>Choose a workout</h1>
      <div className="mode-list">
        {Object.values(defaultSettings).map((initial) => (
          <button
            className="mode-card"
            key={initial.mode}
            type="button"
            onClick={() => onSelect(initial.mode)}
          >
            <strong>{modeNames[initial.mode]}</strong>
            <span>{modeDescriptions[initial.mode]}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
