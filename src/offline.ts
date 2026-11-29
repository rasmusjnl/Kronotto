export type Preparation = "pending" | "ready" | "failed";

export function offlineStatus(cache: Preparation, storage: Preparation): Preparation {
  if (cache === "failed" || storage === "failed") return "failed";
  return cache === "ready" && storage === "ready" ? "ready" : "pending";
}
