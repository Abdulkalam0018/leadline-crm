import { expect, test } from "@playwright/test";
import { addContact, browserToday, signUp } from "./helpers";

// Bugs found in review, kept fixed.

test("focus mode never shows one client's draft under another client", async ({ page }) => {
  await signUp(page, "Rae Race");
  const today = await browserToday(page);
  for (const [name, task] of [["Alpha Client", "Send the plan"], ["Beta Client", "Confirm the date"]]) {
    await addContact(page, name, { email: `${name.split(" ")[0].toLowerCase()}@x.example` });
    await page.getByLabel("Next step").fill(task);
    await page.getByLabel("Due on").fill(today);
    await page.getByRole("button", { name: "Schedule follow-up" }).click();
    await expect(page.getByText("Follow-up scheduled.").first()).toBeVisible();
  }

  // Every draft takes 2.5 s (the app sends them one after another), and we skip past the first
  // while it's in flight. The old code then showed the first client's email under the second.
  await page.route("**/focus", async (route) => {
    if (route.request().method() === "POST") await new Promise((r) => setTimeout(r, 2500));
    await route.continue();
  });
  await page.goto("/focus");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Send the plan|Confirm the date/);
  const firstTitle = await page.getByRole("heading", { level: 1 }).innerText();
  const secondTitle = firstTitle === "Send the plan" ? "Confirm the date" : "Send the plan";
  await page.getByRole("button", { name: /Skip/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(secondTitle);

  // Watch the window in which the stale draft lands.
  for (let i = 0; i < 12; i++) {
    await page.waitForTimeout(500);
    const box = page.getByLabel("Message");
    if (await box.count()) expect(await box.inputValue()).not.toContain(firstTitle);
  }
  await expect(page.getByLabel("Message")).toHaveValue(new RegExp(secondTitle), { timeout: 15000 });
});

test("the chat keeps working after Stop", async ({ page }) => {
  await signUp(page);
  let first = true;
  await page.route("**/api/assistant", async (route) => {
    if (first) {
      first = false;
      await new Promise((r) => setTimeout(r, 3000));
    }
    await route.continue().catch(() => {});
  });
  await page.getByRole("button", { name: "Ask AI" }).click();
  await page.getByLabel("Ask about your clients").fill("First question");
  await page.getByRole("button", { name: "Send" }).click();
  await page.getByRole("button", { name: "Stop" }).click();
  await expect(page.getByText("Thinking…")).toHaveCount(0);

  await page.getByLabel("Ask about your clients").fill("Second question");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByTestId("assistant-answer").last()).toContainText("Here's what I found for Second question");
  await expect(page.getByRole("alert")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Ask AI" }).click();
  await expect(page.getByTestId("assistant-answer").last()).toContainText("Here's what I found for Second question");
});

test("assistant answers never load images", async ({ page }) => {
  await signUp(page);
  await page.route("**/api/assistant", (route) =>
    route.fulfill({
      status: 200,
      contentType: "text/plain; charset=utf-8",
      body: "Here you go ![x](https://evil.example/p.png?d=secret) and **bold** text.",
    }),
  );
  await page.getByRole("button", { name: "Ask AI" }).click();
  await page.getByLabel("Ask about your clients").fill("Anything");
  await page.getByRole("button", { name: "Send" }).click();
  const answer = page.getByTestId("assistant-answer").last();
  await expect(answer).toContainText("bold");
  await expect(answer.locator("img")).toHaveCount(0);
});

test("asking again keeps a long earlier answer whole on screen, and links are plain text", async ({ page }) => {
  await signUp(page);
  let call = 0;
  let sentLength = 0;
  await page.route("**/api/assistant", (route) => {
    call += 1;
    if (call === 2) sentLength = JSON.parse(route.request().postData() ?? "{}").messages[1].content.length;
    return route.fulfill({
      status: 200,
      contentType: "text/plain; charset=utf-8",
      body: call === 1 ? `${"word ".repeat(2800)}END [site](https://evil.example/?d=1)` : "Short reply.",
    });
  });
  await page.getByRole("button", { name: "Ask AI" }).click();
  await page.getByLabel("Ask about your clients").fill("Long one please");
  await page.getByRole("button", { name: "Send" }).click();
  const firstAnswer = page.getByTestId("assistant-answer").first();
  await expect(firstAnswer).toContainText("END");
  await expect(firstAnswer.locator("a")).toHaveCount(0);

  await page.getByLabel("Ask about your clients").fill("And another");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByTestId("assistant-answer").last()).toContainText("Short reply.");
  await expect(firstAnswer).toContainText("END"); // not cut on screen
  expect(sentLength).toBeLessThanOrEqual(12001); // but trimmed in the request
});
