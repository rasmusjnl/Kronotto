import { type Settings } from "./workout";

export const modeNames: Record<Settings["mode"], string> = {
  amrap: "AMRAP",
  forTime: "For Time",
  emom: "EMOM",
  tabata: "Tabata",
};

export function formatTime(milliseconds: number, round: "up" | "down" = "down") {
  const seconds =
    round === "up" ? Math.ceil(milliseconds / 1_000) : Math.floor(milliseconds / 1_000);
  return [Math.floor(seconds / 60), seconds % 60]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");
}

export function roundCount(count: number) {
  return `${count} ${count === 1 ? "round" : "rounds"}`;
}
