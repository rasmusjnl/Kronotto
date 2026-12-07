import { expect, test, type Page } from "@playwright/test";
import { setWheel } from "./wheel";

function changeVisibility(page: Page, hidden: boolean) {
  return page.evaluate((hidden) => {
    Object.defineProperty(document, "hidden", { configurable: true, value: hidden });
    document.dispatchEvent(new Event("visibilitychange"));
  }, hidden);
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (...args) {
      const accent =
        this.getAttribute("role") === "timer"
          ? "clockAccents"
          : this.classList.contains("round-count")
            ? "roundAccents"
            : this.classList.contains("navigation-screen")
              ? "navigationAnimations"
              : null;
      if (accent) {
        const { dataset } = document.documentElement;
        dataset[accent] = String(Number(dataset[accent] ?? 0) + 1);
      }
      const animation = animate.apply(this, args);
      if (accent === "navigationAnimations") {
        animation.currentTime = 0;
        const { opacity, transform } = getComputedStyle(this);
        const { dataset } = document.documentElement;
        dataset.navigationStartOpacity = opacity;
        dataset.navigationStartOffset = String(new DOMMatrixReadOnly(transform).m41);
      }
      return animation;
    };
  });
  await page.clock.install({ time: 0 });
  await page.clock.pauseAt(1_000);
  await page.goto("./");
});

for (const { mode, label, before, after, selected } of [
  { mode: "AMRAP", label: "Duration", before: "10:00", after: "10:15", selected: "615" },
  { mode: "EMOM", label: "Intervals", before: "10", after: "11", selected: "11" },
  { mode: "Tabata", label: "Work seconds", before: "20", after: "21", selected: "21" },
  { mode: "Tabata", label: "Rest seconds", before: "10", after: "11", selected: "11" },
  { mode: "Tabata", label: "Rounds", before: "8", after: "9", selected: "9" },
]) {
  test(`${mode} ${label} wheel resizes both values and respects reduced motion`, async ({
    page,
  }) => {
    await page.getByRole("button", { name: new RegExp(mode) }).tap();
    const wheel = page.getByRole("spinbutton", { name: label });
    const increase = page.getByRole("button", { name: `Increase ${label.toLowerCase()}` });
    await wheel.evaluate((element) => {
      element.addEventListener("transitionrun", (event) => {
        if (!(event instanceof TransitionEvent) || event.propertyName !== "transform") return;
        if (!(event.target instanceof HTMLElement)) return;
        element.dataset.resized = [element.dataset.resized, event.target.textContent].join(" ");
      });
    });
    await increase.tap();
    await expect(wheel).toHaveAttribute("aria-valuenow", selected);
    await expect(wheel).toHaveAttribute("data-resized", new RegExp(before));
    await expect(wheel).toHaveAttribute("data-resized", new RegExp(after));

    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.reload();
    await expect(wheel.getByText(before, { exact: true })).toHaveCSS("transition-duration", "0s");
    await increase.tap();
    await expect(wheel).toHaveAttribute("aria-valuenow", selected);
    expect(await wheel.evaluate((element) => element.getAnimations({ subtree: true }))).toEqual([]);
  });
}

test("accents live Tabata phase changes, including the workout start", async ({ page }) => {
  const accents = page.locator("html");
  await page.getByRole("button", { name: /Tabata/ }).tap();
  await setWheel(page.getByRole("spinbutton", { name: "Work seconds" }), 2);
  await setWheel(page.getByRole("spinbutton", { name: "Rest seconds" }), 1);
  await page.getByRole("button", { name: "Mute workout sounds" }).tap();
  await page.getByRole("button", { name: "Start", exact: true }).tap();
  await expect(page.getByRole("timer")).toHaveText("00:10");
  await page.clock.runFor(9_000);
  await expect(page.getByRole("timer")).toHaveText("00:01");
  await expect(accents).not.toHaveAttribute("data-clock-accents");
  await page.clock.runFor(1_000);
  await expect(accents).toHaveAttribute("data-clock-accents", "1");
  const timer = page.getByRole("timer");
  const clockBounds = await timer.boundingBox();
  await page.clock.runFor(2_000);
  await expect(page.getByText("Rest", { exact: true })).toBeVisible();
  await expect(accents).toHaveAttribute("data-clock-accents", "2");
  expect(await timer.boundingBox()).toEqual(clockBounds);
  await page.clock.runFor(1_000);
  await expect(page.getByText("Round 2 of 8")).toBeVisible();
  await expect(accents).toHaveAttribute("data-clock-accents", "3");
});

test("skips accents with reduced motion and plays subsequent EMOM intervals when enabled", async ({
  page,
}) => {
  const accents = page.locator("html");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: /EMOM/ }).tap();
  const intervalLength = page.getByRole("spinbutton", { name: "Interval length" });
  await intervalLength.press("Home");
  await page.getByRole("button", { name: "Custom time" }).tap();
  await setWheel(intervalLength, 2);
  await page.getByRole("button", { name: "Start", exact: true }).tap();
  await page.getByRole("button", { name: /Skip countdown/ }).tap();
  await expect(page.getByText("Interval 1 of 10")).toBeVisible();
  await page.clock.runFor(2_000);
  await expect(page.getByText("Interval 2 of 10")).toBeVisible();
  await expect(accents).not.toHaveAttribute("data-clock-accents");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect
    .poll(() => page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches))
    .toBe(false);
  await page.clock.runFor(2_000);
  await expect(page.getByText("Interval 3 of 10")).toBeVisible();
  await expect(accents).toHaveAttribute("data-clock-accents", "1");
});

test("skips Tabata phase changes missed in the background", async ({ page }) => {
  const accents = page.locator("html");
  await page.getByRole("button", { name: /Tabata/ }).tap();
  await setWheel(page.getByRole("spinbutton", { name: "Work seconds" }), 2);
  await setWheel(page.getByRole("spinbutton", { name: "Rest seconds" }), 1);
  await page.getByRole("button", { name: "Start", exact: true }).tap();
  await page.getByRole("button", { name: /Skip countdown/ }).tap();
  await expect(accents).toHaveAttribute("data-clock-accents", "1");
  await changeVisibility(page, true);
  await page.clock.setSystemTime(3_100);
  await changeVisibility(page, false);
  await expect(page.getByText("Rest", { exact: true })).toBeVisible();
  await expect(accents).toHaveAttribute("data-clock-accents", "1");
  await page.clock.runFor(1_000);
  await expect(page.getByText("Round 2 of 8")).toBeVisible();
  await expect(accents).toHaveAttribute("data-clock-accents", "2");
});

test("skips the start accent when the countdown ends in the background", async ({ page }) => {
  await page.getByRole("button", { name: /For Time/ }).tap();
  await page.getByRole("button", { name: "Start", exact: true }).tap();
  await expect(page.getByRole("timer")).toHaveText("00:10");
  await changeVisibility(page, true);
  await page.clock.setSystemTime(12_000);
  await changeVisibility(page, false);
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  await expect(page.getByRole("timer")).toHaveText("00:01");
  await expect(page.locator("html")).not.toHaveAttribute("data-clock-accents");
});

test("highlights the AMRAP count after +1 and Undo while keeping the clock steady", async ({
  page,
}) => {
  const accents = page.locator("html");
  await page.getByRole("button", { name: /AMRAP/ }).tap();
  await page.getByRole("button", { name: "Start", exact: true }).tap();
  await page.getByRole("button", { name: /Skip countdown/ }).tap();
  await expect(accents).toHaveAttribute("data-clock-accents", "1");
  await expect(accents).not.toHaveAttribute("data-round-accents");
  const clock = page.getByRole("timer");
  const bounds = await clock.boundingBox();
  const add = page.getByRole("button", { name: "+1 round" });
  const undo = page.getByRole("button", { name: "Undo" });
  await add.tap();
  await expect(page.getByText("1 round", { exact: true })).toBeVisible();
  await expect(accents).toHaveAttribute("data-round-accents", "1");
  await undo.tap();
  await expect(page.getByText("0 rounds", { exact: true })).toBeVisible();
  await expect(accents).toHaveAttribute("data-round-accents", "2");
  await expect(accents).toHaveAttribute("data-clock-accents", "1");
  expect(await clock.boundingBox()).toEqual(bounds);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect
    .poll(() => page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches))
    .toBe(true);
  await add.tap();
  await expect(page.getByText("1 round", { exact: true })).toBeVisible();
  await undo.tap();
  await expect(page.getByText("0 rounds", { exact: true })).toBeVisible();
  await expect(accents).toHaveAttribute("data-round-accents", "2");
});

test("animates navigation through setup and History while preserving browser Back and Forward", async ({
  page,
}) => {
  const animations = page.locator("html");
  const picker = page.getByRole("heading", { name: "Choose a workout" });
  const setup = page.getByRole("heading", { name: "AMRAP" });
  const history = page.getByRole("heading", { name: "History" });
  await expect(picker).toBeVisible();
  await expect(animations).not.toHaveAttribute("data-navigation-animations");
  await page.getByRole("button", { name: /AMRAP/ }).tap();
  await expect(setup).toBeVisible();
  await expect(animations).toHaveAttribute("data-navigation-animations", "1");
  await expect(animations).toHaveAttribute("data-navigation-start-offset", "16");
  await expect(animations).toHaveAttribute("data-navigation-start-opacity", "0.55");
  await page.goBack();
  await expect(picker).toBeVisible();
  await expect(animations).toHaveAttribute("data-navigation-animations", "2");
  await expect(animations).toHaveAttribute("data-navigation-start-offset", "-16");
  await page.getByRole("button", { name: "More", exact: true }).tap();
  await page.getByRole("button", { name: "History", exact: true }).tap();
  await expect(history).toBeVisible();
  await expect(animations).toHaveAttribute("data-navigation-animations", "3");
  await expect(animations).toHaveAttribute("data-navigation-start-offset", "16");
  await page.goBack();
  await expect(picker).toBeVisible();
  await expect(animations).toHaveAttribute("data-navigation-animations", "4");
  await page.goForward();
  await expect(history).toBeVisible();
  await expect(animations).toHaveAttribute("data-navigation-animations", "5");

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect
    .poll(() => page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches))
    .toBe(true);
  await page.getByRole("button", { name: "Back", exact: true }).tap();
  await expect(picker).toBeVisible();
  await page.getByRole("button", { name: /AMRAP/ }).tap();
  await expect(setup).toBeVisible();
  await expect(animations).toHaveAttribute("data-navigation-animations", "5");
});

test("slides between the History list and a saved workout and respects Reduce Motion", async ({
  page,
}) => {
  const animations = page.locator("html");
  await page.getByRole("button", { name: /For Time/ }).tap();
  await page.getByRole("button", { name: "Start", exact: true }).tap();
  await page.getByRole("button", { name: /Skip countdown/ }).tap();
  await page.getByRole("button", { name: "Finish", exact: true }).tap();
  await page.getByRole("button", { name: "Done", exact: true }).tap();
  await page.getByRole("button", { name: "More", exact: true }).tap();
  await page.getByRole("button", { name: "History", exact: true }).tap();

  const entry = page.getByRole("button", { name: /For Time.*Completed/ });
  const detail = page.getByRole("heading", { name: "For Time", exact: true });
  await expect(animations).toHaveAttribute("data-navigation-animations", "2");
  await entry.tap();
  await expect(detail).toBeVisible();
  await expect(animations).toHaveAttribute("data-navigation-animations", "3");
  await expect(animations).toHaveAttribute("data-navigation-start-offset", "16");
  await expect(animations).toHaveAttribute("data-navigation-start-opacity", "0.55");

  await page.goBack();
  await expect(entry).toBeVisible();
  await expect(animations).toHaveAttribute("data-navigation-animations", "4");
  await expect(animations).toHaveAttribute("data-navigation-start-offset", "-16");
  await page.goForward();
  await expect(detail).toBeVisible();
  await expect(animations).toHaveAttribute("data-navigation-animations", "5");

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect
    .poll(() => page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches))
    .toBe(true);
  await page.getByRole("button", { name: "Back", exact: true }).tap();
  await expect(entry).toBeVisible();
  await entry.tap();
  await expect(detail).toBeVisible();
  await expect(animations).toHaveAttribute("data-navigation-animations", "5");
});
