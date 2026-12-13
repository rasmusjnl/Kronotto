import { type WorkoutMode } from "./workout";

export const modeNames: Record<WorkoutMode, string> = {
  amrap: "AMRAP",
  forTime: "For Time",
  emom: "EMOM",
  tabata: "Tabata",
};

export function roundCount(count: number) {
  return `${count} ${count === 1 ? "round" : "rounds"}`;
}
