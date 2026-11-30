import { useId, useState } from "react";
import { NumberWheel } from "./NumberWheel";
import { validateSettings, workoutDurationMs, type Settings } from "./workout";
import { formatTime } from "./workout-display";

type SetupProps = {
  settings: Settings;
  onChange: (update: (settings: Settings) => Settings) => void;
  onBack: () => void;
  onStart: () => void;
};

export function Setup({ settings, onChange, onBack, onStart }: SetupProps) {
  const [submitted, setSubmitted] = useState(false);
  const validationErrors = validateSettings(settings);
  const canStart = Object.keys(validationErrors).length === 0;
  const errors = submitted ? validationErrors : {};
  const plannedDuration =
    settings.mode === "emom" || settings.mode === "tabata" ? workoutDurationMs(settings) : null;

  return (
    <form
      className="setup"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        setSubmitted(true);
        if (canStart) onStart();
      }}
    >
      <div className="settings">
        {settings.mode === "amrap" && (
          <DurationField
            label="Duration"
            value={settings.duration}
            error={errors.duration}
            optionalSeconds
            onChange={(update) =>
              onChange((current) =>
                current.mode === "amrap"
                  ? { ...current, duration: update(current.duration) }
                  : current,
              )
            }
          />
        )}
        {settings.mode === "forTime" && (
          <>
            <label className="toggle">
              <span>Time cap</span>
              <input
                type="checkbox"
                checked={settings.cap !== null}
                onChange={(event) => {
                  const cap = event.currentTarget.checked ? 0 : null;
                  onChange((current) =>
                    current.mode === "forTime" ? { ...current, cap } : current,
                  );
                }}
              />
            </label>
            {settings.cap !== null && (
              <DurationField
                label="Cap duration"
                value={settings.cap}
                error={errors.cap}
                optionalSeconds
                onChange={(update) =>
                  onChange((current) =>
                    current.mode === "forTime" && current.cap !== null
                      ? { ...current, cap: update(current.cap) }
                      : current,
                  )
                }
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
              onChange={(update) =>
                onChange((current) =>
                  current.mode === "emom"
                    ? { ...current, interval: update(current.interval) }
                    : current,
                )
              }
            />
            <NumberWheel
              label="Intervals"
              value={settings.intervals}
              error={errors.intervals}
              onChange={(intervals) =>
                onChange((current) =>
                  current.mode === "emom" ? { ...current, intervals } : current,
                )
              }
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
                  onChange={(work) =>
                    onChange((current) =>
                      current.mode === "tabata" ? { ...current, work } : current,
                    )
                  }
                />
                <NumberWheel
                  label="Rest seconds"
                  value={settings.rest}
                  error={errors.rest}
                  onChange={(rest) =>
                    onChange((current) =>
                      current.mode === "tabata" ? { ...current, rest } : current,
                    )
                  }
                />
              </div>
            </fieldset>
            <NumberWheel
              label="Rounds"
              value={settings.rounds}
              error={errors.rounds}
              onChange={(rounds) =>
                onChange((current) =>
                  current.mode === "tabata" ? { ...current, rounds } : current,
                )
              }
            />
          </>
        )}
      </div>
      <footer className="actions">
        {plannedDuration !== null && (
          <p className="planned-duration">
            Planned total <strong>{canStart ? formatTime(plannedDuration) : "—"}</strong>
          </p>
        )}
        <div className="setup-actions">
          <button className="setup-back" type="button" onClick={onBack}>
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M13 8H3m4-4L3 8l4 4" />
            </svg>
            Back
          </button>
          <button className="primary" type="submit">
            Start
          </button>
        </div>
      </footer>
    </form>
  );
}

type DurationFieldProps = {
  label: string;
  value: number;
  error?: string;
  optionalSeconds?: boolean;
  onChange: (update: (value: number) => number) => void;
};

function DurationField({ label, value, error, optionalSeconds, onChange }: DurationFieldProps) {
  const errorId = useId();
  const minutes = Math.floor(value / 60);
  const seconds = value % 60;
  const maxMinutes = Math.floor(Number.MAX_SAFE_INTEGER / 60);
  const [showSeconds, setShowSeconds] = useState(seconds !== 0);
  const secondsVisible = !optionalSeconds || showSeconds || seconds !== 0;

  return (
    <fieldset className="setting">
      <legend>{label}</legend>
      <div className={secondsVisible ? "wheels" : undefined}>
        <NumberWheel
          label="Minutes"
          value={minutes}
          max={maxMinutes}
          describedBy={error && errorId}
          onChange={(next) =>
            onChange((current) => Math.min(Number.MAX_SAFE_INTEGER, next * 60 + (current % 60)))
          }
        />
        {secondsVisible && (
          <NumberWheel
            label="Seconds"
            value={seconds}
            max={minutes === maxMinutes ? Number.MAX_SAFE_INTEGER % 60 : 59}
            describedBy={error && errorId}
            onChange={(next) =>
              onChange((current) =>
                Math.min(Number.MAX_SAFE_INTEGER, Math.floor(current / 60) * 60 + next),
              )
            }
          />
        )}
      </div>
      {optionalSeconds && (
        <button
          type="button"
          className="seconds-toggle"
          aria-expanded={secondsVisible}
          onClick={() => {
            setShowSeconds(!secondsVisible);
            if (secondsVisible) onChange((current) => current - (current % 60));
          }}
        >
          {secondsVisible ? "Remove seconds" : "Add seconds"}
        </button>
      )}
      {error && (
        <p className="error" role="alert" id={errorId}>
          {error}
        </p>
      )}
    </fieldset>
  );
}
