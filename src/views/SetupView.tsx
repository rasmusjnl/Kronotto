import { useState } from "react";
import { BackButton } from "../components/BackButton";
import { DurationWheel } from "../components/DurationWheel";
import { NumberWheel } from "../components/NumberWheel";
import { validateSettings, workoutDurationMs, type Settings } from "../workout/workout";
import { formatTime } from "../workout/workout-display";

type SetupProps = {
  settings: Settings;
  defaultTimeCap: number;
  onChange: (update: (settings: Settings) => Settings) => void;
  onBack: () => void;
  onStart: () => void;
};

export function Setup({ settings, defaultTimeCap, onChange, onBack, onStart }: SetupProps) {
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
          <DurationWheel
            label="Duration"
            value={settings.duration}
            error={errors.duration}
            onChange={(duration) =>
              onChange((current) => (current.mode === "amrap" ? { ...current, duration } : current))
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
                  const cap = event.currentTarget.checked ? defaultTimeCap : null;
                  onChange((current) =>
                    current.mode === "forTime" ? { ...current, cap } : current,
                  );
                }}
              />
            </label>
            {settings.cap !== null && (
              <DurationWheel
                label="Cap duration"
                value={settings.cap}
                error={errors.cap}
                onChange={(cap) =>
                  onChange((current) =>
                    current.mode === "forTime" && current.cap !== null
                      ? { ...current, cap }
                      : current,
                  )
                }
              />
            )}
          </>
        )}
        {settings.mode === "emom" && (
          <>
            <DurationWheel
              label="Interval length"
              value={settings.interval}
              error={errors.interval}
              onChange={(interval) =>
                onChange((current) =>
                  current.mode === "emom" ? { ...current, interval } : current,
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
          <BackButton onBack={onBack} />
          <button className="primary" type="submit">
            Start
          </button>
        </div>
      </footer>
    </form>
  );
}
