import { useId, useRef, useState } from "react";
import { validateSettings, type Settings } from "./workout";

type SetupProps = {
  settings: Settings;
  onChange: (settings: Settings) => void;
  onStart: () => void;
};

export function Setup({ settings, onChange, onStart }: SetupProps) {
  const [submitted, setSubmitted] = useState(false);
  const errors = submitted ? validateSettings(settings) : {};

  return (
    <form
      className="setup"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        setSubmitted(true);
        if (Object.keys(validateSettings(settings)).length === 0) onStart();
      }}
    >
      <div className="settings">
        {settings.mode === "amrap" && (
          <DurationField
            label="Duration"
            value={settings.duration}
            error={errors.duration}
            onChange={(duration) => onChange({ ...settings, duration })}
          />
        )}
        {settings.mode === "forTime" && (
          <>
            <label className="toggle">
              <span>Time cap</span>
              <input
                type="checkbox"
                checked={settings.cap !== null}
                onChange={(event) =>
                  onChange({ ...settings, cap: event.currentTarget.checked ? 0 : null })
                }
              />
            </label>
            {settings.cap !== null && (
              <DurationField
                label="Cap duration"
                value={settings.cap}
                error={errors.cap}
                onChange={(cap) => onChange({ ...settings, cap })}
              />
            )}
          </>
        )}
        {settings.mode === "emom" && (
          <>
            <DurationField
              label="Interval length"
              value={settings.interval}
              error={errors.interval}
              onChange={(interval) => onChange({ ...settings, interval })}
            />
            <NumberWheel
              label="Intervals"
              value={settings.intervals}
              error={errors.intervals}
              onChange={(intervals) => onChange({ ...settings, intervals })}
            />
          </>
        )}
        {settings.mode === "tabata" && (
          <>
            <fieldset className="setting">
              <legend>Phase durations</legend>
              <div className="wheels">
                <NumberWheel
                  label="Work seconds"
                  value={settings.work}
                  error={errors.work}
                  onChange={(work) => onChange({ ...settings, work })}
                />
                <NumberWheel
                  label="Rest seconds"
                  value={settings.rest}
                  error={errors.rest}
                  onChange={(rest) => onChange({ ...settings, rest })}
                />
              </div>
            </fieldset>
            <NumberWheel
              label="Rounds"
              value={settings.rounds}
              error={errors.rounds}
              onChange={(rounds) => onChange({ ...settings, rounds })}
            />
          </>
        )}
      </div>
      <footer className="actions">
        <button className="primary" type="submit">
          Start
        </button>
      </footer>
    </form>
  );
}

type DurationFieldProps = {
  label: string;
  value: number;
  error?: string;
  onChange: (value: number) => void;
};

function DurationField({ label, value, error, onChange }: DurationFieldProps) {
  const errorId = useId();
  const minutes = Math.floor(value / 60);
  const seconds = value % 60;

  return (
    <fieldset className="setting">
      <legend>{label}</legend>
      <div className="wheels">
        <NumberWheel
          label="Minutes"
          value={minutes}
          describedBy={error && errorId}
          onChange={(next) => onChange(next * 60 + seconds)}
        />
        <NumberWheel
          label="Seconds"
          value={seconds}
          max={59}
          describedBy={error && errorId}
          onChange={(next) => onChange(minutes * 60 + next)}
        />
      </div>
      {error && (
        <p className="error" role="alert" id={errorId}>
          {error}
        </p>
      )}
    </fieldset>
  );
}

type NumberWheelProps = {
  label: string;
  value: number;
  max?: number;
  error?: string;
  describedBy?: string;
  onChange: (value: number) => void;
};

function NumberWheel({
  label,
  value,
  max = Number.MAX_SAFE_INTEGER,
  error,
  describedBy,
  onChange,
}: NumberWheelProps) {
  const errorId = useId();
  const input = useRef<HTMLInputElement>(null);
  const gesture = useRef<{
    pointerId: number;
    startY: number;
    startValue: number;
    dragging: boolean;
  } | null>(null);
  const suppressClick = useRef(false);
  const [draft, setDraft] = useState<string | null>(null);
  const clamp = (value: number) => Math.min(max, Math.max(0, Math.trunc(value)));

  return (
    <div className="wheel-field">
      <label
        className="wheel"
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0) return;
          suppressClick.current = false;
          gesture.current = {
            pointerId: event.pointerId,
            startY: event.clientY,
            startValue: value,
            dragging: false,
          };
        }}
        onPointerMove={(event) => {
          const current = gesture.current;
          if (!current || event.pointerId !== current.pointerId) return;
          const distance = current.startY - event.clientY;
          if (!current.dragging) {
            if (Math.abs(distance) < 6) return;
            current.dragging = true;
            suppressClick.current = true;
            event.currentTarget.setPointerCapture(event.pointerId);
            input.current?.blur();
          }
          const next = clamp(current.startValue + Math.trunc(distance / 30));
          if (next !== value) onChange(next);
        }}
        onPointerUp={() => {
          gesture.current = null;
        }}
        onPointerCancel={() => {
          gesture.current = null;
        }}
        onLostPointerCapture={() => {
          gesture.current = null;
        }}
        onClickCapture={(event) => {
          if (!suppressClick.current) return;
          event.preventDefault();
          event.stopPropagation();
          suppressClick.current = false;
        }}
      >
        <span className="wheel-neighbor" aria-hidden="true">
          {value > 0 ? value - 1 : " "}
        </span>
        <input
          ref={input}
          type="number"
          inputMode="numeric"
          min={0}
          max={max}
          value={draft ?? value}
          aria-invalid={Boolean(error || describedBy) || undefined}
          aria-describedby={error ? errorId : describedBy}
          onBlur={() => setDraft(null)}
          onChange={(event) => {
            const next = clamp(event.currentTarget.valueAsNumber || 0);
            setDraft(event.currentTarget.value === "" ? "" : String(next));
            onChange(next);
          }}
        />
        <span className="wheel-neighbor" aria-hidden="true">
          {value < max ? value + 1 : " "}
        </span>
        <span className="wheel-label">{label}</span>
      </label>
      {error && (
        <p className="error" role="alert" id={errorId}>
          {error}
        </p>
      )}
    </div>
  );
}
