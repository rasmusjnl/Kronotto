import { useRef, useState } from "react";
import { BackButton } from "../components/BackButton";
import { DurationWheel } from "../components/DurationWheel";
import { NumberWheel } from "../components/NumberWheel";
import { validateSettings, workoutDurationMs, type Settings } from "../workout/workout";
import { defaultSettings, hasDefaultSettings } from "../workout/workout-defaults";
import { formatTime } from "../utils/format-time";
import { modeNames } from "../workout/workout-display";
import "./SetupView.css";

type SetupProps = {
  settings: Settings;
  onChange: (update: (settings: Settings) => Settings) => void;
  onBack: () => void;
  onStart: () => void;
};

function SetupForm({ settings, onChange, onBack, onStart }: SetupProps) {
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
                  const cap = event.currentTarget.checked ? defaultSettings.forTime.cap : null;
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

export function SetupView({ settings, onChange, onBack, onStart }: SetupProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  const [resetCount, setResetCount] = useState(0);

  return (
    <>
      <div className="setup-header">
        <h1 ref={heading} tabIndex={-1}>
          {modeNames[settings.mode]}
        </h1>
        {!hasDefaultSettings(settings) && (
          <button
            type="button"
            className="setup-reset"
            onClick={(event) => {
              if (event.currentTarget === document.activeElement) {
                heading.current?.focus();
              }
              onChange(() => defaultSettings[settings.mode]);
              setResetCount((count) => count + 1);
            }}
          >
            Reset to defaults
          </button>
        )}
      </div>
      <SetupForm
        key={resetCount}
        settings={settings}
        onChange={onChange}
        onBack={onBack}
        onStart={onStart}
      />
    </>
  );
}
