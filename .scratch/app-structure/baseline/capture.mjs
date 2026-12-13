import { mkdir } from "node:fs/promises";
import { expect } from "@playwright/test";
import { devices, webkit } from "playwright";

const output = process.argv[2] ?? new URL("./captures/", import.meta.url).pathname;
const baseURL = "http://127.0.0.1:4173/Kronotto/";
await mkdir(output, { recursive: true });

const browser = await webkit.launch();
try {
  const context = await browser.newContext({
    ...devices["iPhone 15"],
    baseURL,
    colorScheme: "dark",
    reducedMotion: "reduce",
    locale: "en-US",
    timezoneId: "Europe/Helsinki",
  });
  const page = await context.newPage();
  const button = (name) => page.getByRole("button", { name, exact: typeof name === "string" });
  const heading = (name) => page.getByRole("heading", { name, exact: true });
  const capture = (name) =>
    page.screenshot({ path: `${output}/${name}.png`, scale: "css", animations: "disabled" });

  await context.clock.install({ time: new Date("2026-12-13T10:00:00Z") });
  await context.clock.pauseAt(new Date("2026-12-13T10:00:01Z"));
  await page.goto("./");
  await expect(button("Offline ready")).toBeVisible({ timeout: 10_000 });
  await expect(heading("Choose a workout")).toBeVisible();
  await capture("01-picker");
  await button("Mute workout sounds").tap();

  await button(/EMOM/).tap();
  const interval = page.getByRole("spinbutton", { name: "Interval length" });
  await expect(interval).toHaveAttribute("aria-valuetext", "1:00");
  await expect(page.getByRole("spinbutton", { name: "Intervals" })).toHaveAttribute(
    "aria-valuenow",
    "10",
  );
  await capture("02-setup-wheels");
  await button("Back").tap();

  await button(/AMRAP/).tap();
  const duration = page.getByRole("spinbutton", { name: "Duration" });
  await duration.press("ArrowUp");
  await expect(duration).toHaveAttribute("aria-valuenow", "615");
  await button("Start").tap();
  await expect(heading("Get ready")).toBeVisible();
  await context.clock.runFor(12_000);
  await expect(page.getByRole("timer")).toHaveText("10:13");
  await button("+1 round").tap();
  await expect(page.getByText("1 round", { exact: true })).toBeVisible();
  await capture("03-active-workout");
  await button("End workout").tap();
  await expect(page.getByRole("dialog", { name: "End workout?" })).toBeVisible();
  await capture("04-exit-confirmation");
  await button("Save as stopped early").tap();
  await expect(heading("Stopped early")).toBeVisible();
  await button("Done").tap();
  await button("More").tap();
  await button("History").tap();
  await button(/AMRAP.*Stopped early/).tap();
  await expect(heading("AMRAP")).toBeVisible();
  await expect(page.getByText("10:15", { exact: true })).toBeVisible();
  await expect(page.getByText("00:02", { exact: true })).toBeVisible();
  await expect(page.getByText("1 round", { exact: true })).toBeVisible();
  await capture("05-history-detail");
  await button("Done").tap();

  await button(/Tabata/).tap();
  await button("Start").tap();
  await expect(heading("Get ready")).toBeVisible();
  await context.clock.runFor(31_000);
  await expect(page.getByText("Rest", { exact: true })).toBeVisible();
  await expect(page.getByRole("timer")).toHaveText("00:09");
  await capture("06-tabata-rest");
  await button("End workout").tap();
  await button("Discard workout").tap();
  await expect(heading("Choose a workout")).toBeVisible();

  await button(/For Time/).tap();
  await page.getByRole("checkbox", { name: "Time cap" }).uncheck();
  await button("Start").tap();
  await expect(heading("Get ready")).toBeVisible();
  await context.clock.runFor(12_000);
  await button("Pause").tap();
  await expect(button("Resume")).toBeVisible();
  await page.reload();
  await expect(button("Resume")).toBeVisible();
  await expect(page.getByRole("timer")).toHaveText("00:02");
  await context.clock.runFor(3_000);
  await expect(page.getByRole("timer")).toHaveText("00:02");
  console.log(`Captured six ${page.viewportSize().width} × ${page.viewportSize().height} screens in WebKit ${browser.version()}.`);
  console.log("Seeded history, mute, last-used settings and a paused workout. Reload recovered the 00:02 timer.");
} finally {
  await browser.close();
}
