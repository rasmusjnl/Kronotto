import { useState } from "react";
import { NumberWheel } from "./NumberWheel";
import "./DurationWheel.css";

const quarterMinute = 15;
const maxDuration = Number.MAX_SAFE_INTEGER;

type DurationWheelProps = {
  label: string;
  value: number;
  error?: string;
  onChange: (seconds: number) => void;
};

export function DurationWheel({ label, value, error, onChange }: DurationWheelProps) {
  const [custom, setCustom] = useState(false);
  const quarterIndex = Math.floor(value / quarterMinute);
  // Keep the exact time between its neighboring quarter minutes until the user moves away.
  const hasExactTime = !custom && value % quarterMinute !== 0;
  const selectedIndex = custom ? value : quarterIndex + Number(hasExactTime);
  const maxIndex = custom
    ? maxDuration
    : Math.floor(maxDuration / quarterMinute) + Number(hasExactTime);

  function secondsAt(index: number) {
    if (custom) return index;
    if (!hasExactTime || index <= quarterIndex) return index * quarterMinute;
    if (index === selectedIndex) return value;
    return (index - 1) * quarterMinute;
  }

  return (
    <fieldset className="setting">
      <legend>{label}</legend>
      <NumberWheel
        key={custom ? "custom" : "quarter-minute"}
        label={label}
        value={selectedIndex}
        max={maxIndex}
        error={error}
        clock={{ custom, secondsAt }}
        onChange={(index) => onChange(secondsAt(index))}
      />
      <div className="duration-wheel-actions">
        <button type="button" onClick={() => setCustom(!custom)}>
          {custom ? "Done" : "Custom time"}
        </button>
      </div>
    </fieldset>
  );
}
