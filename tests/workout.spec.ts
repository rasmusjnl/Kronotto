import { expect, test } from "@playwright/test";
import { setWheel } from "./wheel";

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: 0 });
  await page.clock.pauseAt(1_000);
  await page.goto("./");
});

test("returns from setup using browser Back or the Back button beside Start", async ({ page }) => {
  const picker = page.getByRole("heading", { name: "Choose a workout" });
  const mode = page.getByRole("heading", { name: "AMRAP" });
  await page.getByRole("button", { name: /AMRAP/ }).tap();
  await expect(mode).toBeVisible();
  await page.getByRole("spinbutton", { name: "Duration" }).press("ArrowUp");
  await page.goBack();
  await expect(picker).toBeVisible();

  await page.goForward();
  await expect(mode).toBeVisible();
  await expect(page.getByRole("spinbutton", { name: "Duration" })).toHaveAttribute(
    "aria-valuenow",
    "600",
  );
  const setupFooter = page.locator("form footer");
  const start = setupFooter.getByRole("button", { name: "Start", exact: true });
  const back = setupFooter.getByRole("button", { name: "Back", exact: true });
  await expect(start).toBeVisible();
  await expect(back).toBeVisible();
  expect((await back.boundingBox())?.width).toBeCloseTo((await start.boundingBox())!.width, 1);
  await back.tap();
  await expect(picker).toBeVisible();
  await page.goForward();
  await expect(mode).toBeVisible();
});

test("browser Back from a countdown keeps the countdown active", async ({ page }) => {
  await page.getByRole("button", { name: /AMRAP/ }).tap();
  await page.getByRole("button", { name: "Start", exact: true }).tap();
  const countdown = page.getByRole("heading", { name: "Get ready" });
  await expect(countdown).toBeVisible();
  await page.goBack();
  await expect(countdown).toBeVisible();
  await page.getByRole("button", { name: "Cancel", exact: true }).tap();
  await expect(page.getByRole("heading", { name: "AMRAP" })).toBeVisible();
  await page.getByRole("button", { name: "Back", exact: true }).tap();
  await expect(page.getByRole("heading", { name: "Choose a workout" })).toBeVisible();
});

test("runs AMRAP from setup to a result with the final round count", async ({ page }) => {
  await page.getByRole("button", { name: /AMRAP/ }).click();
  const duration = page.getByRole("spinbutton", { name: "Duration" });
  await expect(duration).toHaveAttribute("aria-valuenow", "600");
  await duration.press("Home");
  await page.getByRole("button", { name: "Custom time" }).click();
  await setWheel(duration, 4);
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
  const duration = page.getByRole("spinbutton", { name: "Cap duration" });
  const reset = page.getByRole("button", { name: "Reset to defaults" });
  await expect(cap).toBeChecked();
  await expect(duration).toHaveAttribute("aria-valuetext", "10:00");
  await expect(reset).toBeHidden();
  await cap.uncheck();
  await expect(duration).toBeHidden();
  await cap.check();
  await expect(duration).toHaveAttribute("aria-valuetext", "10:00");
  await cap.uncheck();
  await reset.click();
  await expect(cap).toBeChecked();
  await expect(duration).toHaveAttribute("aria-valuetext", "10:00");
  await expect(reset).toBeHidden();
  await duration.press("Home");
  await page.getByRole("button", { name: "Custom time" }).click();
  await setWheel(duration, 3);
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Get ready" })).toBeVisible();
  await page.clock.runFor(11_000);
  await expect(page.getByRole("timer")).toHaveText("00:01");
  await expect(page.getByText("00:02", { exact: true })).toBeVisible();
  await page.clock.runFor(2_000);
  await expect(page.getByRole("heading", { name: "Time cap" })).toBeVisible();
  await expect(page.getByText("00:03", { exact: true })).toBeVisible();
});

for (const { mode, label, initial } of [
  { mode: "AMRAP", label: "Duration", initial: 600 },
  { mode: "For Time", label: "Cap duration", initial: 600 },
  { mode: "EMOM", label: "Interval length", initial: 60 },
]) {
  test(`${mode} keeps an exact duration when switching back to 15-second steps`, async ({
    page,
  }) => {
    await page.getByRole("button", { name: new RegExp(mode) }).click();
    const wheel = page.getByRole("spinbutton", { name: label });
    const increase = page.getByRole("button", { name: `Increase ${label.toLowerCase()}` });
    await expect(wheel).toHaveAttribute("aria-valuenow", String(initial));
    await increase.tap();
    await expect(wheel).toHaveAttribute("aria-valuenow", String(initial + 15));
    await page.getByRole("button", { name: "Custom time" }).tap();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await wheel.press("ArrowUp");
    await expect(wheel).toHaveAttribute("aria-valuenow", String(initial + 16));
    await page.getByRole("button", { name: "Done" }).tap();
    await expect(wheel).toHaveAttribute("aria-valuenow", String(initial + 16));
    await page.getByRole("button", { name: "Start", exact: true }).tap();
    await page.getByRole("button", { name: "Cancel" }).tap();
    await expect(wheel).toHaveAttribute("aria-valuenow", String(initial + 16));

    await increase.tap();
    await expect(wheel).toHaveAttribute("aria-valuenow", String(initial + 30));
    await increase.tap();
    await expect(wheel).toHaveAttribute("aria-valuenow", String(initial + 45));
  });
}

test("pauses and resumes an uncapped For Time workout before finishing", async ({ page }) => {
  await page.getByRole("button", { name: /For Time/ }).click();
  const cap = page.getByRole("checkbox", { name: "Time cap" });
  await cap.uncheck();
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
  await page.getByRole("button", { name: "Done" }).click();
  await page.getByRole("button", { name: /For Time/ }).click();
  await expect(cap).not.toBeChecked();
});

test("shows the last EMOM interval until its full duration has elapsed", async ({ page }) => {
  await page.getByRole("button", { name: /EMOM/ }).click();
  const total = page.getByText(/^Planned total/);
  await expect(total).toHaveText("Planned total 10:00");
  const intervalLength = page.getByRole("spinbutton", { name: "Interval length" });
  const intervals = page.getByRole("spinbutton", { name: "Intervals" });
  await expect(intervalLength).toHaveAttribute("aria-valuetext", "1:00");
  await expect(intervals).toHaveAttribute("aria-valuenow", "10");
  await intervalLength.press("Home");
  await expect(total).toHaveText("Planned total —");
  await page.getByRole("button", { name: "Custom time" }).tap();
  await setWheel(intervalLength, 2);
  await expect(total).toHaveText("Planned total 00:20");
  await setWheel(intervals, 2);
  await expect(total).toHaveText("Planned total 00:04");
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
  const total = page.getByText(/^Planned total/);
  await expect(total).toHaveText("Planned total 03:50");
  const work = page.getByRole("spinbutton", { name: "Work seconds" });
  const rest = page.getByRole("spinbutton", { name: "Rest seconds" });
  const rounds = page.getByRole("spinbutton", { name: "Rounds" });
  await expect(work).toHaveAttribute("aria-valuenow", "20");
  await expect(rest).toHaveAttribute("aria-valuenow", "10");
  await expect(rounds).toHaveAttribute("aria-valuenow", "8");
  await setWheel(work, 2);
  await expect(total).toHaveText("Planned total 01:26");
  await setWheel(rest, 1);
  await expect(total).toHaveText("Planned total 00:23");
  await setWheel(rounds, 2);
  await expect(total).toHaveText("Planned total 00:05");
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

test("settles a scrolled clock wheel and keeps edits after canceling", async ({ page }) => {
  await page.getByRole("button", { name: /AMRAP/ }).click();
  const duration = page.getByRole("spinbutton", { name: "Duration" });
  const position = await duration.evaluate((element) => element.scrollTop);
  await duration.evaluate((element) => {
    element.scrollTop += 38;
  });
  await expect(duration).toHaveAttribute("aria-valuenow", "615");
  await expect.poll(() => duration.evaluate((element) => element.scrollTop)).toBe(position + 54);
  await page.getByRole("button", { name: "Custom time" }).click();
  await duration.evaluate((element) => {
    element.scrollTop += 38;
  });
  await expect(duration).toHaveAttribute("aria-valuenow", "616");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Get ready" })).toBeVisible();
  await page.clock.runFor(4_000);
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(duration).toHaveAttribute("aria-valuenow", "616");
});

test("keeps concurrent wheel edits and scrolls past the first range", async ({ page }) => {
  await page.getByRole("button", { name: /EMOM/ }).click();
  const intervalLength = page.getByRole("spinbutton", { name: "Interval length" });
  const intervals = page.getByRole("spinbutton", { name: "Intervals" });
  await page
    .getByRole("spinbutton", { name: /Interval length|Intervals/ })
    .evaluateAll(([intervalLength, intervals]) => {
      intervalLength.scrollTop = intervalLength.scrollHeight;
      intervals.scrollTop += 44;
    });
  await expect(intervalLength).toHaveAttribute("aria-valuenow", "3600");
  await expect(intervals).toHaveAttribute("aria-valuenow", "11");
  await expect.poll(() => intervalLength.evaluate((element) => element.scrollTop)).toBe(120 * 54);
  await page.getByRole("button", { name: "Increase interval length" }).tap();
  await expect(intervalLength).toHaveAttribute("aria-valuenow", "3615");
  await expect(intervals).toHaveAttribute("aria-valuenow", "11");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(intervalLength).toHaveAttribute("aria-valuenow", "3615");
  await expect(intervals).toHaveAttribute("aria-valuenow", "11");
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
  await page.getByRole("spinbutton", { name: "Interval length" }).press("Home");
  await setWheel(page.getByRole("spinbutton", { name: "Intervals" }), 0);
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
