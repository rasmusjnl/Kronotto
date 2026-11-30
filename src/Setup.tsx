import { useId, useState } from "react";
import { NumberWheel } from "./NumberWheel";
import { validateSettings, type Settings } from "./workout";

type SetupProps = {
  settings: Settings;
  onChange: (update: (settings: Settings) => Settings) => void;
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
  onChange: (update: (value: number) => number) => void;
};

function DurationField({ label, value, error, onChange }: DurationFieldProps) {
  const errorId = useId();
  const minutes = Math.floor(value / 60);
  const maxMinutes = Math.floor(Number.MAX_SAFE_INTEGER / 60);

  return (
    <fieldset className="setting">
      <legend>{label}</legend>
      <div className="wheels">
        <NumberWheel
          label="Minutes"
          value={minutes}
          max={maxMinutes}
          describedBy={error && errorId}
          onChange={(next) =>
            onChange((current) => Math.min(Number.MAX_SAFE_INTEGER, next * 60 + (current % 60)))
          }
        />
        <NumberWheel
          label="Seconds"
          value={value % 60}
          max={minutes === maxMinutes ? Number.MAX_SAFE_INTEGER % 60 : 59}
          describedBy={error && errorId}
          onChange={(next) =>
            onChange((current) =>
              Math.min(Number.MAX_SAFE_INTEGER, Math.floor(current / 60) * 60 + next),
            )
          }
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
