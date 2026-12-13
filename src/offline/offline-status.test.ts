import { expect, it } from "vitest";
import { offlineStatus } from "./offline-status";

it("keeps preparing until the launch cache and workout storage are available", () => {
  expect(offlineStatus("pending", "ready")).toBe("pending");
  expect(offlineStatus("ready", "pending")).toBe("pending");
  expect(offlineStatus("ready", "ready")).toBe("ready");
});

it("reports a failure if either part of offline preparation fails", () => {
  expect(offlineStatus("failed", "pending")).toBe("failed");
  expect(offlineStatus("ready", "failed")).toBe("failed");
});
