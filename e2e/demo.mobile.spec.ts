import { expect, test } from "@playwright/test";

test("demo works on a phone without sideways scrolling", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Try it with sample data" }).click();
  await page.waitForURL("**/today");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Two people are waiting on you.");
  for (const path of ["/today", "/contacts"]) {
    await page.goto(path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, `${path} scrolls sideways`).toBeLessThanOrEqual(0);
  }
});
