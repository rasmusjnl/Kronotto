import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: 0 });
  await page.clock.pauseAt(1_000);
  await page.goto("./");
});

test("runs AMRAP from setup to a result with the final round count", async ({ page }) => {
  await page.getByRole("button", { name: /AMRAP/ }).click();
  await expect(page.getByRole("spinbutton", { name: "Minutes" })).toHaveValue("10");
  await page.getByRole("spinbutton", { name: "Minutes" }).fill("0");
  await page.getByRole("spinbutton", { name: "Seconds" }).fill("4");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByRole("timer")).toHaveText("00:10");
  await page.clock.runFor(10_000);
  await expect(page.getByRole("timer")).toHaveText("00:04");
  await page.getByRole("button", { name: "+1 round" }).click();
  await page.getByRole("button", { name: "+1 round" }).click();
  await page.getByRole("button", { name: "Undo" }).click();
  await page.clock.runFor(4_000);
  await expect(page.getByRole("heading", { name: "Completed" })).toBeVisible();
  await expect(page.getByText("1 round", { exact: true })).toBeVisible();
});

test("counts up in For Time and ends automatically at the optional cap", async ({ page }) => {
  await page.getByRole("button", { name: /For Time/ }).click();
  const cap = page.getByRole("checkbox", { name: "Time cap" });
  await expect(cap).not.toBeChecked();
  await cap.check();
  await page.getByRole("spinbutton", { name: "Seconds" }).fill("3");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Get ready" })).toBeVisible();
  await page.clock.runFor(11_000);
  await expect(page.getByRole("timer")).toHaveText("00:01");
  await expect(page.getByText("00:02", { exact: true })).toBeVisible();
  await page.clock.runFor(2_000);
  await expect(page.getByRole("heading", { name: "Time cap" })).toBeVisible();
  await expect(page.getByText("00:03", { exact: true })).toBeVisible();
});

test("pauses and resumes an uncapped For Time workout before finishing", async ({ page }) => {
  await page.getByRole("button", { name: /For Time/ }).click();
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Get ready" })).toBeVisible();
  await page.clock.runFor(12_000);
  await page.getByRole("button", { name: "Pause" }).click();
  await expect(page.getByRole("button", { name: "Resume" })).toBeVisible();
  await page.clock.runFor(6_000);
  await expect(page.getByRole("timer")).toHaveText("00:02");
  await page.getByRole("button", { name: "Resume" }).click();
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  await page.clock.runFor(1_000);
  await page.getByRole("button", { name: "Finish" }).click();
  await expect(page.getByRole("heading", { name: "Completed" })).toBeVisible();
  await expect(page.getByText("00:03", { exact: true })).toBeVisible();
});

test("shows the last EMOM interval until its full duration has elapsed", async ({ page }) => {
  await page.getByRole("button", { name: /EMOM/ }).click();
  const minutes = page.getByRole("spinbutton", { name: "Minutes" });
  const seconds = page.getByRole("spinbutton", { name: "Seconds" });
  const intervals = page.getByRole("spinbutton", { name: "Intervals" });
  await expect(minutes).toHaveValue("1");
  await expect(seconds).toHaveValue("0");
  await expect(intervals).toHaveValue("10");
  await minutes.fill("0");
  await seconds.fill("2");
  await intervals.fill("2");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Get ready" })).toBeVisible();
  await page.clock.runFor(10_000);
  await expect(page.getByText("Interval 1 of 2")).toBeVisible();
  await page.clock.runFor(2_000);
  await expect(page.getByText("Interval 2 of 2")).toBeVisible();
  await expect(page.getByRole("timer")).toHaveText("00:02");
  await page.clock.runFor(2_000);
  await expect(page.getByRole("heading", { name: "Completed" })).toBeVisible();
});

test("shows Tabata work and rest and finishes at the end of the last work period", async ({
  page,
}) => {
  await page.getByRole("button", { name: /Tabata/ }).click();
  const work = page.getByRole("spinbutton", { name: "Work seconds" });
  const rest = page.getByRole("spinbutton", { name: "Rest seconds" });
  const rounds = page.getByRole("spinbutton", { name: "Rounds" });
  await expect(work).toHaveValue("20");
  await expect(rest).toHaveValue("10");
  await expect(rounds).toHaveValue("8");
  await work.fill("2");
  await rest.fill("1");
  await rounds.fill("2");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Get ready" })).toBeVisible();
  await page.clock.runFor(10_000);
  await expect(page.getByText("Work", { exact: true })).toBeVisible();
  await expect(page.getByText("Round 1 of 2")).toBeVisible();
  await page.clock.runFor(2_000);
  await expect(page.getByText("Rest", { exact: true })).toBeVisible();
  await page.clock.runFor(1_000);
  await expect(page.getByText("Work", { exact: true })).toBeVisible();
  await expect(page.getByText("Round 2 of 2")).toBeVisible();
  await page.clock.runFor(2_000);
  await expect(page.getByRole("heading", { name: "Completed" })).toBeVisible();
  await expect(page.getByText("00:05", { exact: true })).toBeVisible();
});

test("saves Stopped early using the elapsed time when the confirmation opened", async ({
  page,
}) => {
  await page.getByRole("button", { name: /AMRAP/ }).click();
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Get ready" })).toBeVisible();
  await page.clock.runFor(12_000);
  await page.getByRole("button", { name: "End workout" }).click();
  const confirmation = page.getByRole("dialog", { name: "End workout?" });
  await expect(confirmation).toBeVisible();
  await page.clock.runFor(9_000);
  await confirmation.getByRole("button", { name: "Save as stopped early" }).click();
  await expect(page.getByRole("heading", { name: "Stopped early" })).toBeVisible();
  await expect(page.getByText("00:02", { exact: true })).toBeVisible();
});

test("swipes a duration wheel and returns to the same edits after canceling", async ({ page }) => {
  await page.getByRole("button", { name: /AMRAP/ }).click();
  const seconds = page.getByRole("spinbutton", { name: "Seconds" });
  const wheel = await seconds.boundingBox();
  if (!wheel) throw new Error("Seconds wheel is missing");
  await page.mouse.move(wheel.x + wheel.width / 2, wheel.y + wheel.height / 2);
  await page.mouse.down();
  await page.mouse.move(wheel.x + wheel.width / 2, wheel.y + wheel.height / 2 - 32, { steps: 4 });
  await page.mouse.up();
  await expect(seconds).toHaveValue("1");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Get ready" })).toBeVisible();
  await page.clock.runFor(4_000);
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(seconds).toHaveValue("1");
  await expect(page.getByRole("spinbutton", { name: "Minutes" })).toHaveValue("10");
});

test("reports the mute setting and keeps it while moving into a workout", async ({ page }) => {
  const mute = page.getByRole("button", { name: "Mute workout sounds" });
  await expect(mute).toHaveAttribute("aria-pressed", "false");
  const icon = mute.locator("svg");
  await expect(icon).toBeVisible();
  await expect(mute).toHaveText("");
  const soundOn = await icon.innerHTML();
  await mute.click();
  await page.getByRole("button", { name: /AMRAP/ }).click();
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(mute).toHaveAttribute("aria-pressed", "true");
  expect(await icon.innerHTML()).not.toBe(soundOn);
  await mute.click();
  await expect(mute).toHaveAttribute("aria-pressed", "false");
});

test("shows inline errors for zero EMOM duration and interval count", async ({ page }) => {
  await page.getByRole("button", { name: /EMOM/ }).click();
  await page.getByRole("spinbutton", { name: "Minutes" }).fill("0");
  await page.getByRole("spinbutton", { name: "Intervals" }).fill("0");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByRole("alert")).toHaveText([
    "Enter a duration greater than zero.",
    "Enter at least one interval.",
  ]);
  await expect(page.getByRole("timer")).toHaveCount(0);
});

test("keeps For Time paused after canceling discard and confirms removal", async ({ page }) => {
  await page.getByRole("button", { name: /For Time/ }).click();
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Get ready" })).toBeVisible();
  await page.clock.runFor(12_000);
  await page.getByRole("button", { name: "Pause" }).click();
  await page.getByRole("button", { name: "Discard", exact: true }).click();
  const confirmation = page.getByRole("dialog", { name: "Discard workout?" });
  await expect(confirmation.getByRole("button", { name: "Save as stopped early" })).toHaveCount(0);
  await confirmation.getByRole("button", { name: "Keep going" }).click();
  await expect(page.getByRole("button", { name: "Resume" })).toBeVisible();
  await expect(page.getByRole("timer")).toHaveText("00:02");
  await page.getByRole("button", { name: "Discard", exact: true }).click();
  await confirmation.getByRole("button", { name: "Discard workout" }).click();
  await expect(page.getByRole("heading", { name: "Choose a workout" })).toBeVisible();
});

test("keeps a running workout on track when the wall clock changes", async ({ page }) => {
  await page.getByRole("button", { name: /AMRAP/ }).click();
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Get ready" })).toBeVisible();
  await page.clock.runFor(12_000);
  await expect(page.getByRole("timer")).toHaveText("09:58");
  await page.clock.setSystemTime(-60_000);
  await page.clock.runFor(1_000);
  await expect(page.getByRole("timer")).toHaveText("09:57");
  await expect(page.getByRole("button", { name: "+1 round" })).toBeEnabled();
});
