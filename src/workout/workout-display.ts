import { type Settings } from "./workout";

export const modeNames: Record<Settings["mode"], string> = {
  amrap: "AMRAP",
  forTime: "For Time",
  emom: "EMOM",
  tabata: "Tabata",
};

export function roundCount(count: number) {
  return `${count} ${count === 1 ? "round" : "rounds"}`;
}
