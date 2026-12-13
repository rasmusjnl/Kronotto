import { type Settings, type WorkoutMode } from "./workout";

export const defaultSettings = {
  amrap: { mode: "amrap", duration: 600 },
  forTime: { mode: "forTime", cap: 600 },
  emom: { mode: "emom", interval: 60, intervals: 10 },
  tabata: { mode: "tabata", work: 20, rest: 10, rounds: 8 },
} satisfies Record<WorkoutMode, Settings>;

export function hasDefaultSettings(settings: Settings): boolean {
  switch (settings.mode) {
    case "amrap":
      return settings.duration === defaultSettings.amrap.duration;
    case "forTime":
      return settings.cap === defaultSettings.forTime.cap;
    case "emom":
      return (
        settings.interval === defaultSettings.emom.interval &&
        settings.intervals === defaultSettings.emom.intervals
      );
    case "tabata":
      return (
        settings.work === defaultSettings.tabata.work &&
        settings.rest === defaultSettings.tabata.rest &&
        settings.rounds === defaultSettings.tabata.rounds
      );
  }
}
