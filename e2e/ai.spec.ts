import { expect, test } from "@playwright/test";
import { addContact, browserToday, signUp } from "./helpers";

// The server runs with LEADLINE_AI_MOCK=1, so answers are deterministic and free.

test("paste an email to create a contact with a note, deal and follow-up", async ({ page }) => {
  await signUp(page);
  await page.goto("/contacts/capture");
  await page.getByRole("button", { name: "Use an example email" }).click();
  await page.getByRole("button", { name: "Fill in the details" }).click();
  await expect(page.getByRole("heading", { name: "Check the details" })).toBeVisible();

  await expect(page.getByLabel("Email")).toHaveValue("jonas.weber@alpinetrails.example");
  await page.getByLabel("Name").fill("Jonas Weber");
  await page.getByLabel("Company").fill("Alpine Trails");
  await page.getByRole("button", { name: "Save contact" }).click();

  await page.waitForURL(/\/contacts\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { level: 1, name: "Jonas Weber" })).toBeVisible();
  await expect(page.getByText("Captured from pasted text")).toBeVisible();
  await expect(page.getByText("New project")).toBeVisible();
  await expect(page.getByText("$5,000 open")).toBeVisible();
  await expect(page.getByText("Reply to their message")).toBeVisible();
});

test("capture review keeps edits when a save fails", async ({ page }) => {
  await signUp(page);
  await page.goto("/contacts/capture");
  await page.getByRole("button", { name: "Use an example email" }).click();
  await page.getByRole("button", { name: "Fill in the details" }).click();
  await page.getByLabel("Name").fill("Jonas Weber");
  await page.getByLabel(/^Value/).fill("lots");
  await page.getByRole("button", { name: "Save contact" }).click();
  await expect(page.getByText("Enter an amount like 2500.")).toBeVisible();
  await expect(page.getByLabel("Name")).toHaveValue("Jonas Weber");
});

test("brief me suggests a next step that can be scheduled", async ({ page }) => {
  await signUp(page);
  await addContact(page, "Aisha Bello", { email: "aisha@greenline.example" });
  await page.getByRole("button", { name: "Brief me" }).click();
  await expect(page.getByText("Aisha Bello has 0 deal(s) and 0 note(s) on record.").first()).toBeVisible();
  await page.getByRole("button", { name: /Schedule “Check in with Aisha Bello”/ }).click();
  await expect(page.getByRole("status").filter({ hasText: "Scheduled" })).toBeVisible();
  await page.reload();
  await expect(page.getByText("Check in with Aisha Bello").first()).toBeVisible();
});

test("draft an email and open it in the mail app", async ({ page }) => {
  await signUp(page, "Sam Writer");
  await addContact(page, "Tom Okafor", { email: "tom@okafor.example" });
  await page.getByRole("button", { name: "Chase the proposal" }).click();
  await expect(page.getByLabel("Message")).toHaveValue(/Hi Tom,\n\nChase the proposal\n\nBest,\nSam Writer/);
  const href = await page.getByRole("link", { name: "Open in email app" }).getAttribute("href");
  expect(href).toMatch(/^mailto:tom@okafor\.example\?subject=/);
});

test("Ask Leadline streams an answer from the assistant panel", async ({ page }) => {
  await signUp(page);
  await addContact(page, "Chat Client");
  await page.getByRole("button", { name: "Ask AI" }).click();
  await page.getByLabel("Ask about your clients").fill("Who is overdue?");
  await page.getByRole("button", { name: "Send" }).click();
  const answer = page.getByTestId("assistant-answer").last();
  await expect(answer).toContainText("Here's what I found for Who is overdue?");
  await expect(answer).toContainText("Aisha Bello's follow-up is overdue.");
  await expect(answer.locator("li")).toHaveCount(2); // Markdown list rendered

  // Questions can come from the command palette too
  await page.keyboard.press("Escape");
  await page.keyboard.press("ControlOrMeta+k");
  await page.getByPlaceholder("Search clients, run a command, or ask a question…").fill("How much can I close?");
  await page.getByRole("option", { name: /Ask Leadline: “How much can I close\?”/ }).click();
  await expect(page.getByTestId("assistant-answer").last()).toContainText("How much can I close?");
});

test("assistant API rejects signed-out callers and bad input", async ({ page, request }) => {
  const anon = await request.post("/api/assistant", { data: { messages: [{ role: "user", content: "hi" }] } });
  expect(anon.status()).toBe(401);
  await signUp(page);
  const bad = await page.request.post("/api/assistant", { data: { messages: [{ role: "assistant", content: "hi" }] } });
  expect(bad.status()).toBe(400);
});

test("focus mode works through due follow-ups with drafted emails", async ({ page }) => {
  await signUp(page, "Fay Focus");
  const today = await browserToday(page);
  for (const [name, task] of [["First Client", "Send the plan"], ["Second Client", "Confirm the date"]]) {
    await addContact(page, name, { email: `${name.split(" ")[0].toLowerCase()}@x.example` });
    await page.getByLabel("Next step").fill(task);
    await page.getByLabel("Due on").fill(today);
    await page.getByRole("button", { name: "Schedule follow-up" }).click();
    await expect(page.getByText("Follow-up scheduled.").first()).toBeVisible();
  }

  await page.goto("/today");
  await page.getByRole("link", { name: /Work through 2 follow-ups/ }).click();
  await expect(page.getByText("1 of 2")).toBeVisible();
  await expect(page.getByLabel("Message")).toHaveValue(/Best,\nFay Focus/);
  await page.getByRole("button", { name: "Mark done", exact: true }).click();
  await expect(page.getByText("2 of 2")).toBeVisible();
  await page.getByRole("button", { name: "Snooze 2 days" }).click();
  await expect(page.getByRole("heading", { name: "Queue cleared." })).toBeVisible();
  await expect(page.getByText("1 done, 1 snoozed, 0 skipped.")).toBeVisible();

  await page.goto("/today");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("No one is waiting on you today.");
});

test("assistant tables and record references use the signed-in workspace", async ({ page }) => {
  await signUp(page);
  await addContact(page, "Iris Example");
  const contactUrl = page.url();
  await page.route("**/api/assistant", route => route.fulfill({
    contentType: "text/plain",
    body: "| Contact | Next step |\n| --- | --- |\n| Iris Example | Review the proposal |\n| Unknown Person | Call back |",
  }));
  await page.getByRole("button", { name: "Ask AI" }).click();
  await page.getByLabel("Ask about your clients").fill("What is coming up?");
  await page.getByRole("button", { name: "Send" }).click();
  const answer = page.getByTestId("assistant-answer");
  await expect(answer.getByRole("table")).toContainText("Review the proposal");
  await expect(answer.getByRole("link")).toHaveCount(1);
  await expect(answer.getByRole("link", { name: "Iris Example" })).toHaveAttribute("href", new URL(contactUrl).pathname);
});
