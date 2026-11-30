import { expect, type Locator } from "@playwright/test";

export async function setWheel(wheel: Locator, value: number) {
  const current = Number(await wheel.getAttribute("aria-valuenow"));
  const key = value > current ? "ArrowUp" : "ArrowDown";
  for (let step = 0; step < Math.abs(value - current); step++) {
    await wheel.press(key);
  }
  await expect(wheel).toHaveAttribute("aria-valuenow", String(value));
}
