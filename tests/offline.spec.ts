import { expect, test } from "@playwright/test";
import { setWheel } from "./wheel";

test("relaunches offline and keeps workout results and settings", async ({ context, page }) => {
  await page.goto("./");
  await expect(page.getByRole("button", { name: "Offline ready", exact: true })).toBeVisible();
  await context.setOffline(true);
  await page.close();
  await context.clock.install({ time: 0 });
  await context.clock.pauseAt(1_000);
  const reopened = await context.newPage();
  await reopened.goto("./");
  await expect(reopened.getByRole("button", { name: "Offline ready", exact: true })).toBeVisible();
  const networkAvailable = await reopened.evaluate(() =>
    fetch("./offline-network-probe", { cache: "no-store" }).then(
      () => true,
      () => false,
    ),
  );
  expect(networkAvailable).toBe(false);

  await reopened.getByRole("button", { name: /AMRAP/ }).click();
  await reopened.getByRole("spinbutton", { name: "Duration" }).press("Home");
  await reopened.getByRole("button", { name: "Custom time" }).click();
  await setWheel(reopened.getByRole("spinbutton", { name: "Duration" }), 3);
  await reopened.getByRole("button", { name: "Start", exact: true }).click();
  await expect(reopened.getByRole("heading", { name: "Get ready" })).toBeVisible();
  await context.clock.runFor(10_000);
  await reopened.getByRole("button", { name: "+1 round" }).click();
  await expect(reopened.getByRole("button", { name: /offline/i })).toHaveCount(0);
  await expect(reopened.getByText("1 round", { exact: true })).toBeVisible();
  await context.clock.runFor(3_000);
  await expect(reopened.getByRole("heading", { name: "Completed" })).toBeVisible();
  await expect(reopened.getByRole("button", { name: /offline/i })).toHaveCount(0);
  await reopened.getByRole("button", { name: "Done" }).click();
  await reopened.getByRole("button", { name: "More", exact: true }).click();
  await reopened.getByRole("button", { name: "History", exact: true }).click();
  await expect(reopened.getByRole("list", { name: "Saved workouts" })).toContainText("1 round");
  await reopened.getByRole("button", { name: "Back", exact: true }).click();
  await reopened.getByRole("button", { name: /AMRAP/ }).click();
  await expect(reopened.getByRole("spinbutton", { name: "Duration" })).toHaveAttribute(
    "aria-valuenow",
    "3",
  );
});

test("shows how to add Kronotto to the iPhone Home Screen", async ({ page }) => {
  await page.goto("./");
  const phone = page.getByRole("button", { name: "Offline ready" });
  const install = page.getByRole("button", { name: "Add to Home Screen" });
  await expect(phone).toBeVisible();
  await expect(install).toBeHidden();
  await phone.tap();
  await install.tap();
  const guide = page.getByRole("dialog", { name: "Add to Home Screen" });
  await expect(guide.getByText(/Open Kronotto from your Home Screen/)).toBeVisible();
  await expect(guide).toContainText("Offline ready");
  await guide.getByRole("button", { name: "Done" }).click();
  await expect(guide).toHaveCount(0);
  await expect(install).toBeVisible();
  await install.press("Enter");
  await expect(guide).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(guide).toHaveCount(0);
  await expect(install).toBeVisible();
  await install.press("Escape");
  await expect(install).toBeHidden();
  await expect(phone).toBeFocused();
});

test("checks that the launch cache is complete and repairs missing resources online", async ({
  context,
  page,
}) => {
  await page.goto("./");
  await expect(page.getByRole("button", { name: "Offline ready", exact: true })).toBeVisible();
  await page.evaluate(async () => {
    const icon = new URL("./icon-192.png", location.href);
    for (const name of await caches.keys()) await (await caches.open(name)).delete(icon);
  });
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole("button", { name: "Offline ready", exact: true })).toBeVisible();
  await page.evaluate(async () => {
    const stylesheet = document.querySelector<HTMLLinkElement>("link[rel=stylesheet]");
    if (!stylesheet) throw new Error("Missing launch stylesheet");
    for (const name of await caches.keys()) await (await caches.open(name)).delete(stylesheet.href);
  });
  await page.reload();
  await page.getByRole("button", { name: "Offline unavailable", exact: true }).tap();
  await expect(
    page.getByText("Offline setup couldn’t finish. Open Kronotto online and try again.", {
      exact: true,
    }),
  ).toBeVisible();
  await context.setOffline(false);
  await page.reload();
  await expect(page.getByRole("button", { name: "Offline ready", exact: true })).toBeVisible();
});

test("recovers an expired Time cap offline and saves it once", async ({ context, page }) => {
  await page.goto("./");
  await expect(page.getByRole("button", { name: "Offline ready", exact: true })).toBeVisible();
  await context.setOffline(true);
  await context.clock.install({ time: 0 });
  await context.clock.pauseAt(1_000);
  await page.getByRole("button", { name: /For Time/ }).click();
  await page.getByRole("spinbutton", { name: "Cap duration" }).press("Home");
  await page.getByRole("button", { name: "Custom time" }).click();
  await setWheel(page.getByRole("spinbutton", { name: "Cap duration" }), 5);
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Get ready" })).toBeVisible();
  await context.clock.runFor(11_000);
  await page.getByRole("button", { name: "Pause" }).click();
  await expect(page.getByRole("button", { name: "Resume" })).toBeVisible();
  await context.clock.runFor(8_000);
  await expect(page.getByRole("timer")).toHaveText("00:01");
  await page.getByRole("button", { name: "Resume" }).click();
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  await page.close();

  await context.clock.fastForward(8_000);
  const reopened = await context.newPage();
  await reopened.goto("./");
  await expect(reopened.getByRole("heading", { name: "Time cap" })).toBeVisible();
  await reopened.reload();
  await expect(reopened.getByRole("heading", { name: "Time cap" })).toBeVisible();
  await reopened.getByRole("button", { name: "Done" }).click();
  await reopened.getByRole("button", { name: "More", exact: true }).click();
  await reopened.getByRole("button", { name: "History", exact: true }).click();
  const entries = reopened.getByRole("list", { name: "Saved workouts" }).getByRole("listitem");
  await expect(entries).toHaveCount(1);
  await expect(entries.first()).toContainText("Time cap");
});

test("shows picker-only controls and keeps History navigation inside the app", async ({ page }) => {
  await page.goto("./");
  const phone = page.getByRole("button", { name: "Offline ready" });
  const explanation = page.getByText("Ready to open and run workouts offline.", { exact: true });
  const offlineButton = page.getByRole("button", { name: /offline/i });
  await expect(phone).toBeVisible();
  await expect(page.getByRole("button", { name: "Mute workout sounds" })).toBeVisible();
  await expect(explanation).toBeHidden();
  await phone.tap();
  await expect(phone).toHaveAttribute("aria-expanded", "true");
  await expect(explanation).toBeVisible();

  await phone.press("Escape");
  await expect(explanation).toBeHidden();
  await phone.tap();
  await page.getByText("Kronotto", { exact: true }).tap();
  await expect(phone).toHaveAttribute("aria-expanded", "false");

  await page.getByRole("button", { name: /AMRAP/ }).tap();
  await expect(offlineButton).toHaveCount(0);
  await page.getByRole("button", { name: "Start", exact: true }).tap();
  await expect(page.getByRole("heading", { name: "Get ready" })).toBeVisible();
  await expect(offlineButton).toHaveCount(0);
  await page.getByRole("button", { name: "Cancel", exact: true }).tap();
  await page.getByRole("button", { name: "Back", exact: true }).tap();
  await expect(phone).toHaveAttribute("aria-expanded", "false");
  const more = page.getByRole("button", { name: "More", exact: true });
  const history = page.getByRole("button", { name: "History", exact: true });
  await expect(history).toBeHidden();
  await more.tap();
  await expect(history).toBeVisible();
  await history.press("Escape");
  await expect(more).toBeFocused();
  await expect(history).toBeHidden();
  await more.tap();
  await page.getByText("Kronotto", { exact: true }).tap();
  await expect(history).toBeHidden();
  await more.tap();
  await history.tap();
  await expect(page.getByRole("heading", { name: "History" })).toBeVisible();
  await expect(more).toHaveCount(0);
  await expect(offlineButton).toHaveCount(0);
  await page.goBack();
  await expect(page.getByRole("heading", { name: "Choose a workout" })).toBeVisible();
  await page.goForward();
  await expect(page.getByRole("heading", { name: "History" })).toBeVisible();
  const back = page.getByRole("button", { name: "Back", exact: true });
  const fillsFooter = await back.evaluate(
    (button) =>
      button.getBoundingClientRect().width === button.parentElement?.getBoundingClientRect().width,
  );
  expect(fillsFooter).toBe(true);
  await back.tap();
  await expect(page.getByRole("heading", { name: "Choose a workout" })).toBeVisible();
});

test("explains preparation and updates the open explanation when offline is ready", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const workers = navigator.serviceWorker;
    const register = workers.register.bind(workers);
    workers.register = (...args) =>
      new Promise((resolve) => {
        window.addEventListener(
          "test:start-offline-preparation",
          () => resolve(register(...args)),
          {
            once: true,
          },
        );
      });
  });
  await page.goto("./");
  await page.getByRole("button", { name: "Preparing for offline use" }).tap();
  const explanation = page.getByRole("status");
  await expect(explanation).toHaveText("Kronotto is preparing to work offline.");
  await page.evaluate(() => window.dispatchEvent(new Event("test:start-offline-preparation")));
  await expect(page.getByRole("button", { name: "Offline ready" })).toHaveAttribute(
    "aria-expanded",
    "true",
  );
  await expect(explanation).toHaveText("Ready to open and run workouts offline.");
});
