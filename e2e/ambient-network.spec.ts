import { expect, test } from "@playwright/test";
import { signUp } from "./helpers";

test("background remains static when paused and repaints on theme changes", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await signUp(page);
  const canvas = page.locator('canvas[aria-hidden="true"]');
  await expect(canvas).toHaveCount(1);
  await page.getByRole("button", { name: "Pause background" }).click();
  const image = () => canvas.evaluate((element: HTMLCanvasElement) => element.toDataURL());
  const light = await image();
  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("menuitem", { name: "Dark mode" }).click();
  await expect.poll(image).not.toBe(light);
  const dark = await image();
  await page.waitForTimeout(150);
  expect(await image()).toBe(dark);
  await page.reload();
  await expect(page.getByRole("button", { name: "Resume background" })).toBeVisible();
  await page.getByRole("button", { name: "Resume background" }).click();
  await expect(page.getByRole("button", { name: "Pause background" })).toBeVisible();
});
