import { expect, test } from "@playwright/test";
import { setWheel } from "./wheel";

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: 0 });
  await page.clock.pauseAt(1_000);
  await page.goto("./");
});

test("starts immediately when the countdown clock is tapped and resumes after reload", async ({
  page,
}) => {
  await page.getByRole("button", { name: /For Time/ }).click();
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Get ready" })).toBeVisible();
  await page.clock.runFor(3_000);
  await expect(page.getByRole("timer")).toHaveText("00:07");
  await page.getByRole("button", { name: /Skip countdown/ }).tap();
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  await expect(page.getByRole("timer")).toHaveText("00:00");
  await page.clock.runFor(2_000);
  await page.reload();
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  await expect(page.getByRole("timer")).toHaveText("00:02");
});

test("restores a paused AMRAP with its round count after reload", async ({ page }) => {
  await page.getByRole("button", { name: /AMRAP/ }).click();
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.getByRole("heading", { name: "Get ready" }).waitFor();
  await page.clock.runFor(12_000);
  await page.getByRole("button", { name: "+1 round" }).click();
  await page.getByRole("button", { name: "Pause" }).click();
  await expect(page.getByRole("button", { name: "Resume" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "Resume" })).toBeVisible();
  await expect(page.getByRole("timer")).toHaveText("09:58");
  await expect(page.getByText("1 round", { exact: true })).toBeVisible();
  await page.clock.runFor(10_000);
  await expect(page.getByRole("timer")).toHaveText("09:58");
  await page.getByRole("button", { name: "Resume" }).click();
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  await page.clock.runFor(1_000);
  await expect(page.getByRole("timer")).toHaveText("09:57");
});

test("restores countdown edits after closing the app before the workout starts", async ({
  context,
  page,
}) => {
  await page.getByRole("button", { name: /AMRAP/ }).click();
  const duration = page.getByRole("spinbutton", { name: "Duration" });
  await duration.press("Home");
  for (let quarter = 0; quarter < 9; quarter++) await duration.press("ArrowUp");
  await expect(duration).toHaveAttribute("aria-valuetext", "2:15");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Get ready" })).toBeVisible();
  await page.close();

  await context.clock.fastForward(30_000);
  const reopened = await context.newPage();
  await reopened.goto("./");
  await expect(reopened.getByRole("spinbutton", { name: "Duration" })).toHaveAttribute(
    "aria-valuenow",
    "135",
  );
  await expect(reopened.getByRole("timer")).toHaveCount(0);
  await reopened.getByRole("button", { name: "Start", exact: true }).click();
  await expect(reopened.getByRole("timer")).toHaveText("00:10");
});

test("returns immediately to the edited setup when reloading during a countdown", async ({
  context,
  page,
}) => {
  await page.getByRole("button", { name: /EMOM/ }).click();
  await setWheel(page.getByRole("spinbutton", { name: "Intervals" }), 4);
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Get ready" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("spinbutton", { name: "Intervals" })).toHaveAttribute(
    "aria-valuenow",
    "4",
  );
  await expect(page.getByRole("timer")).toHaveCount(0);

  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Get ready" })).toBeVisible();
  await context.addInitScript(() =>
    Object.defineProperty(navigator, "locks", { value: undefined }),
  );
  await page.reload();
  await expect(page.getByRole("spinbutton", { name: "Intervals" })).toHaveAttribute(
    "aria-valuenow",
    "4",
  );
  await expect(page.getByRole("timer")).toHaveCount(0);
});

test("opens setup with the saved settings when repeating a result", async ({ page }) => {
  await page.getByRole("button", { name: /For Time/ }).click();
  await page.getByRole("spinbutton", { name: "Cap duration" }).press("Home");
  await page.getByRole("button", { name: "Custom time" }).click();
  await setWheel(page.getByRole("spinbutton", { name: "Cap duration" }), 8);
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Get ready" })).toBeVisible();
  await page.clock.runFor(11_000);
  await page.getByRole("button", { name: "Finish" }).click();
  await page.getByRole("button", { name: "Repeat workout" }).click();
  await expect(page.getByRole("heading", { name: "For Time" })).toBeVisible();
  await expect(page.getByRole("checkbox", { name: "Time cap" })).toBeChecked();
  await expect(page.getByRole("spinbutton", { name: "Cap duration" })).toHaveAttribute(
    "aria-valuenow",
    "8",
  );
  await expect(page.getByRole("timer")).toHaveCount(0);
});

test("reopens an expired For Time workout and lists its cap result only once", async ({
  context,
  page,
}) => {
  await page.getByRole("button", { name: /For Time/ }).click();
  await page.getByRole("spinbutton", { name: "Cap duration" }).press("Home");
  await page.getByRole("button", { name: "Custom time" }).click();
  await setWheel(page.getByRole("spinbutton", { name: "Cap duration" }), 5);
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Get ready" })).toBeVisible();
  await page.clock.runFor(10_000);
  await expect(page.getByRole("button", { name: "Finish" })).toBeVisible();
  await page.close();

  await context.clock.fastForward(15_000);
  const reopened = await context.newPage();
  await reopened.goto("./");
  await expect(reopened.getByRole("heading", { name: "Time cap" })).toBeVisible();
  await expect(reopened.getByText("00:05", { exact: true })).toBeVisible();
  await reopened.reload();
  await expect(reopened.getByRole("heading", { name: "Time cap" })).toBeVisible();
  await reopened.getByRole("button", { name: "Done" }).click();
  await reopened.getByRole("button", { name: "More", exact: true }).click();
  await reopened.getByRole("button", { name: "History", exact: true }).click();
  const entries = reopened.getByRole("list", { name: "Saved workouts" }).getByRole("listitem");
  await expect(entries).toHaveCount(1);
  await expect(entries.first()).toContainText("For Time");
  await expect(entries.first()).toContainText("Time cap");
});

test("shows saved settings and rounds in history and confirms deleting a single result", async ({
  page,
}) => {
  await page.getByRole("button", { name: /AMRAP/ }).click();
  const duration = page.getByRole("spinbutton", { name: "Duration" });
  await duration.press("Home");
  for (let quarter = 0; quarter < 8; quarter++) await duration.press("ArrowUp");
  await expect(duration).toHaveAttribute("aria-valuetext", "2:00");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Get ready" })).toBeVisible();
  await page.clock.runFor(12_000);
  await page.getByRole("button", { name: "+1 round" }).click();
  await page.getByRole("button", { name: "End workout" }).click();
  await page.getByRole("button", { name: "Save as stopped early" }).click();
  await page.getByRole("button", { name: "Done" }).click();
  await page.getByRole("button", { name: "More", exact: true }).click();
  await page.getByRole("button", { name: "History", exact: true }).click();
  await page.getByRole("button", { name: /AMRAP.*Stopped early/ }).click();
  await expect(page.getByRole("heading", { name: "AMRAP" })).toBeVisible();
  await expect(page.getByText("02:00", { exact: true })).toBeVisible();
  await expect(page.getByText("00:02", { exact: true })).toBeVisible();
  await expect(page.getByText("1 round", { exact: true })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("heading", { name: "History" })).toBeVisible();
  await page.goForward();
  await expect(page.getByRole("heading", { name: "AMRAP" })).toBeVisible();
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await expect(page.getByRole("heading", { name: "History" })).toBeVisible();
  await page.getByRole("button", { name: /AMRAP.*Stopped early/ }).click();
  await page.getByRole("button", { name: "Repeat workout" }).click();
  await expect(duration).toHaveAttribute("aria-valuetext", "2:00");
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await page.getByRole("button", { name: "More", exact: true }).click();
  await page.getByRole("button", { name: "History", exact: true }).click();
  await page.getByRole("button", { name: /AMRAP.*Stopped early/ }).click();
  await page.getByRole("button", { name: "Done" }).click();
  await expect(page.getByRole("heading", { name: "Choose a workout" })).toBeVisible();
  await page.getByRole("button", { name: "More", exact: true }).click();
  await page.getByRole("button", { name: "History", exact: true }).click();
  await page.getByRole("button", { name: /AMRAP.*Stopped early/ }).click();
  await page.getByRole("button", { name: "Delete result", exact: true }).click();
  const confirmation = page.getByRole("dialog", { name: "Delete this result?" });
  await confirmation.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("heading", { name: "AMRAP" })).toBeVisible();
  await page.getByRole("button", { name: "Delete result", exact: true }).click();
  await confirmation.getByRole("button", { name: "Delete result" }).click();
  await expect(page.getByText("No saved workouts yet.")).toBeVisible();
});

test("catches up to the current interval when reopening a running EMOM", async ({
  context,
  page,
}) => {
  await page.getByRole("button", { name: /EMOM/ }).click();
  const intervalLength = page.getByRole("spinbutton", { name: "Interval length" });
  await intervalLength.press("Home");
  await page.getByRole("button", { name: "Custom time" }).tap();
  await setWheel(intervalLength, 10);
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Get ready" })).toBeVisible();
  await page.clock.runFor(11_000);
  await expect(page.getByText("Interval 1 of 10")).toBeVisible();
  await page.close();
  await context.clock.fastForward(26_000);
  const reopened = await context.newPage();
  await reopened.goto("./");
  await expect(reopened.getByText("Interval 3 of 10")).toBeVisible();
  await expect(reopened.getByRole("timer")).toHaveText("00:03");
  await reopened.reload();
  await expect(reopened.getByText("Interval 3 of 10")).toBeVisible();
});

test("restores the exit confirmation and saves the original elapsed time", async ({ page }) => {
  await page.getByRole("button", { name: /AMRAP/ }).click();
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Get ready" })).toBeVisible();
  await page.clock.runFor(14_000);
  await page.getByRole("button", { name: "End workout" }).click();
  const confirmation = page.getByRole("dialog", { name: "End workout?" });
  await expect(confirmation).toContainText("00:04");
  await page.reload();
  await expect(confirmation).toBeVisible();
  await page.clock.runFor(8_000);
  await confirmation.getByRole("button", { name: "Save as stopped early" }).click();
  await expect(page.getByRole("heading", { name: "Stopped early" })).toBeVisible();
  await expect(page.getByText("00:04", { exact: true })).toBeVisible();
});

test("restores a paused For Time discard confirmation and keeps the workout paused", async ({
  page,
}) => {
  await page.getByRole("button", { name: /For Time/ }).click();
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Get ready" })).toBeVisible();
  await page.clock.runFor(12_000);
  await page.getByRole("button", { name: "Pause" }).click();
  await page.getByRole("button", { name: "Discard", exact: true }).click();
  const confirmation = page.getByRole("dialog", { name: "Discard workout?" });
  await expect(confirmation).toBeVisible();
  await page.reload();
  await confirmation.getByRole("button", { name: "Keep going" }).click();
  await expect(page.getByRole("button", { name: "Resume" })).toBeVisible();
  await page.clock.runFor(10_000);
  await expect(page.getByRole("timer")).toHaveText("00:02");
});

test("routes a second copy to the same live countdown and workout", async ({ context, page }) => {
  await page.getByRole("button", { name: /AMRAP/ }).click();
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Get ready" })).toBeVisible();
  const second = await context.newPage();
  await second.goto("./");
  await expect(second.getByRole("heading", { name: "Get ready" })).toBeVisible();
  await expect(second.getByRole("button", { name: "Start", exact: true })).toHaveCount(0);
  await context.clock.runFor(11_000);
  const increment = (copy: typeof page) => copy.getByRole("button", { name: "+1 round" }).click();
  await Promise.all([increment(page), increment(second)]);
  await expect(page.getByText("2 rounds", { exact: true })).toBeVisible();
  await expect(second.getByText("2 rounds", { exact: true })).toBeVisible();
});

test("remembers mute and the last settings started in each mode across launches", async ({
  page,
}) => {
  const mute = page.getByRole("button", { name: "Mute workout sounds" });
  await mute.click();
  await page.getByRole("button", { name: /For Time/ }).click();
  await page.getByRole("spinbutton", { name: "Cap duration" }).press("Home");
  await page.getByRole("button", { name: "Custom time" }).click();
  await setWheel(page.getByRole("spinbutton", { name: "Cap duration" }), 9);
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Get ready" })).toBeVisible();
  await page.clock.runFor(11_000);
  await page.getByRole("button", { name: "Finish" }).click();
  await page.getByRole("button", { name: "Done" }).click();
  await expect(page.getByRole("heading", { name: "Choose a workout" })).toBeVisible();
  await page.reload();
  await expect(mute).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: /For Time/ }).click();
  await expect(page.getByRole("spinbutton", { name: "Cap duration" })).toHaveAttribute(
    "aria-valuenow",
    "9",
  );
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await page.getByRole("button", { name: /Tabata/ }).click();
  await expect(page.getByRole("spinbutton", { name: "Work seconds" })).toHaveAttribute(
    "aria-valuenow",
    "20",
  );
});

test("resets the current EMOM setup and remembers the last workout until another starts", async ({
  page,
}) => {
  const emom = page.getByRole("button", { name: /EMOM/ });
  const intervalLength = page.getByRole("spinbutton", { name: "Interval length" });
  const intervals = page.getByRole("spinbutton", { name: "Intervals" });
  const reset = page.getByRole("button", { name: "Reset to defaults" });
  const start = page.getByRole("button", { name: "Start", exact: true });

  await emom.click();
  await expect(reset).toBeHidden();
  await intervals.press("ArrowUp");
  await expect(reset).toBeVisible();
  await intervals.press("ArrowDown");
  await expect(reset).toBeHidden();
  await intervalLength.press("ArrowUp");
  await intervals.press("ArrowUp");
  await start.click();
  await page.getByRole("button", { name: /Skip countdown/ }).click();
  await page.getByRole("button", { name: "End workout" }).click();
  await page.getByRole("button", { name: "Discard workout" }).click();
  await emom.click();
  await expect(intervalLength).toHaveAttribute("aria-valuetext", "1:15");
  await expect(intervals).toHaveAttribute("aria-valuenow", "11");

  await page.getByRole("button", { name: "Custom time" }).click();
  await reset.press("Enter");
  await expect(reset).toBeHidden();
  await expect(page.getByRole("heading", { name: "EMOM" })).toBeFocused();
  await expect(intervalLength).toHaveAttribute("aria-valuetext", "1:00");
  await expect(intervals).toHaveAttribute("aria-valuenow", "10");
  await expect(page.getByText(/^Planned total/)).toHaveText("Planned total 10:00");
  await expect(page.getByRole("button", { name: "Custom time" })).toBeVisible();
  await page.getByRole("button", { name: "Back", exact: true }).click();

  await page.reload();
  await emom.click();
  await expect(intervalLength).toHaveAttribute("aria-valuetext", "1:15");
  await expect(intervals).toHaveAttribute("aria-valuenow", "11");
  await reset.click();
  await start.click();
  await page.getByRole("button", { name: /Skip countdown/ }).click();
  await expect(page.getByText("Interval 1 of 10")).toBeVisible();
  await expect(page.getByRole("timer")).toHaveText("01:00");
});

test("keeps a wall clock correction made in the foreground out of later catch-up", async ({
  page,
}) => {
  await page.getByRole("button", { name: /AMRAP/ }).click();
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Get ready" })).toBeVisible();
  await page.clock.runFor(12_000);
  await expect(page.getByRole("timer")).toHaveText("09:58");
  await page.clock.setSystemTime(3_600_000);
  await page.evaluate(() => {
    for (const hidden of [true, false]) {
      Object.defineProperty(document, "hidden", { configurable: true, value: hidden });
      document.dispatchEvent(new Event("visibilitychange"));
    }
    Reflect.deleteProperty(document, "hidden");
  });
  await page.clock.runFor(1_000);
  await expect(page.getByRole("timer")).toHaveText("09:57");
});
