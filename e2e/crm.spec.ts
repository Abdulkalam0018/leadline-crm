import { expect, test } from "@playwright/test";
import { addContact, browserToday, signUp } from "./helpers";

test("contact, note and follow-up flow through to Today, with Undo", async ({ page }) => {
  await signUp(page);
  await addContact(page, "Jonas Weber", { email: "jonas@alpine.example", company: "Alpine Trails" });

  // Note
  await page.getByLabel("New note").fill("Wants a booking page before spring.");
  await page.getByRole("button", { name: "Save note" }).click();
  await expect(page.getByText("Wants a booking page before spring.")).toBeVisible();
  await expect(page.getByLabel("New note")).toHaveValue("");

  // Follow-up due today
  const today = await browserToday(page);
  await page.getByLabel("Next step").fill("Send the rough plan");
  await page.getByLabel("Due on").fill(today);
  await page.getByRole("button", { name: "Schedule follow-up" }).click();
  await expect(page.getByText("Follow-up scheduled.").first()).toBeVisible();

  // Shows on Today under Due, and the headline and sidebar badge count it
  await page.getByRole("link", { name: "Today", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("One person is waiting on you.");
  await expect(page.getByRole("tab", { name: "Due (1)" })).toBeVisible();
  await expect(page.getByRole("tabpanel").getByText("Send the rough plan")).toBeVisible();

  // Tick it off; it leaves the list at once, and Undo brings it back
  const list = page.getByRole("tabpanel");
  await page.getByRole("checkbox", { name: "Mark “Send the rough plan” as done" }).click();
  await expect(list.getByText("Send the rough plan")).toHaveCount(0);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(list.getByText("Send the rough plan")).toBeVisible();

  // Done for real; gone after a reload
  await page.getByRole("checkbox", { name: "Mark “Send the rough plan” as done" }).click();
  await expect(page.getByText("Follow-up done").first()).toBeVisible();
  await page.reload();
  await expect(page.getByRole("tabpanel").getByText("Send the rough plan")).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("No one is waiting on you today.");
  await expect(page.getByText("Done: Send the rough plan (Jonas Weber)")).toBeVisible(); // in Recent activity
});

test("a follow-up can be snoozed", async ({ page }) => {
  await signUp(page);
  await addContact(page, "Snooze Person");
  await page.getByLabel("Next step").fill("Call back");
  await page.getByLabel("Due on").fill(await browserToday(page));
  await page.getByRole("button", { name: "Schedule follow-up" }).click();
  await expect(page.getByText("Follow-up scheduled.").first()).toBeVisible();

  await page.goto("/today");
  await page.getByRole("button", { name: "More for Call back" }).click();
  await page.getByRole("menuitem", { name: "3 days" }).click();
  await expect(page.getByText("Snoozed until in 3 days")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("tab", { name: "Due (0)" })).toBeVisible();
  await page.getByRole("tab", { name: /Week|Next 7 days/ }).click();
  await expect(page.getByText("Call back")).toBeVisible();
});

test("deals move through the pipeline and totals update", async ({ page }) => {
  await signUp(page);
  await addContact(page, "Priya Raman");

  await page.getByText("+ Add a deal").click();
  await page.getByLabel("What's the work?").fill("Ordering site");
  await page.getByLabel("Value").fill("6,800");
  await page.getByRole("button", { name: "Add deal" }).click();
  await expect(page.getByText("Deal added.").first()).toBeVisible();
  await expect(page.getByText("$6,800 open")).toBeVisible();

  await page.goto("/pipeline");
  const lead = page.locator('section[data-stage="lead"]');
  const proposal = page.locator('section[data-stage="proposal"]');
  await expect(lead.getByText("Ordering site")).toBeVisible();

  await page.getByLabel("Stage for Ordering site").selectOption("proposal");
  await expect(proposal.getByText("Ordering site")).toBeVisible();
  await expect(page.getByText("Moved to Proposal")).toBeVisible();
  await page.reload();
  await expect(proposal.getByText("Ordering site")).toBeVisible();

  // Drag and drop to Won, then Undo, then win it for real
  const won = page.locator('section[data-stage="won"]');
  await page.getByTestId("deal-card").filter({ hasText: "Ordering site" }).dragTo(won);
  await expect(won.getByText("Ordering site")).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).last().click();
  await expect(proposal.getByText("Ordering site")).toBeVisible();
  await page.getByTestId("deal-card").filter({ hasText: "Ordering site" }).dragTo(won);
  await expect(won.getByText("Ordering site")).toBeVisible();
  await page.waitForTimeout(500);
  await page.reload();
  await expect(won.getByText("Ordering site")).toBeVisible();

  await page.goto("/today");
  await expect(page.getByText("Won this month").locator("..")).toContainText("$6,800");
});

test("new deal dialog on the pipeline", async ({ page }) => {
  await signUp(page);
  await addContact(page, "Dialog Client");
  await page.goto("/pipeline");
  await page.getByRole("button", { name: "New deal" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Contact").selectOption({ label: "Dialog Client" });
  await dialog.getByLabel("What's the work?").fill("Logo design");
  await dialog.getByLabel("Value").fill("900");
  await dialog.getByRole("button", { name: "Add deal" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('section[data-stage="lead"]').getByText("Logo design")).toBeVisible();
});

test("deal value is validated", async ({ page }) => {
  await signUp(page);
  await addContact(page, "Val Idate");
  await page.getByText("+ Add a deal").click();
  await page.getByLabel("What's the work?").fill("Thing");
  await page.getByLabel("Value").fill("-50");
  await page.getByRole("button", { name: "Add deal" }).click();
  await expect(page.getByText("Enter an amount like 2500 or 2500.50.")).toBeVisible();
});

test("contacts can be searched, edited and deleted", async ({ page }) => {
  await signUp(page);
  await addContact(page, "Marcus Lindqvist", { company: "Fjord Labs" });
  await addContact(page, "Elena Petrova", { company: "Studio Petrova" });

  await page.goto("/contacts");
  await page.getByLabel("Search contacts").fill("fjord");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page.getByRole("link", { name: "Marcus Lindqvist" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Elena Petrova" })).toHaveCount(0);

  await page.getByRole("link", { name: "Marcus Lindqvist" }).click();
  const sheet = page.getByRole("dialog");
  // On a busy dev server the first click can land before the page is interactive; retry until the panel opens.
  await expect(async () => {
    await page.getByRole("button", { name: "Edit details" }).click();
    await expect(sheet).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 15000 });
  await sheet.getByLabel("Role").fill("Head of Product");
  await sheet.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Contact saved.").first()).toBeVisible();
  await expect(page.getByText("Head of Product at Fjord Labs")).toBeVisible();

  page.once("dialog", (d) => d.accept());
  await sheet.getByRole("button", { name: "Delete contact" }).click();
  await expect(page).toHaveURL(/\/contacts$/);
  await expect(page.getByRole("link", { name: "Marcus Lindqvist" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Elena Petrova" })).toBeVisible();
});

test("empty account can load sample data", async ({ page }) => {
  await signUp(page);
  await page.getByRole("button", { name: "Load sample data" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Two people are waiting on you.");
  await page.goto("/contacts");
  await expect(page.getByRole("row")).toHaveCount(9); // header + 8 sample contacts
});

test("command palette jumps to a client and runs actions", async ({ page }) => {
  await signUp(page);
  await addContact(page, "Palette Person", { company: "Cmd Co" });
  await page.goto("/today");
  await page.keyboard.press("ControlOrMeta+k");
  await page.getByPlaceholder("Search clients, run a command, or ask a question…").fill("Palette");
  await page.getByRole("option", { name: /Palette Person/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Palette Person" })).toBeVisible();

  await page.getByRole("button", { name: /Search clients or run a command/ }).click();
  await page.getByRole("option", { name: "Pipeline" }).click();
  await expect(page).toHaveURL(/\/pipeline$/);
});

test("dark mode can be switched on and off", async ({ page }) => {
  await signUp(page);
  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("menuitem", { name: "Dark mode" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("menuitem", { name: "Light mode" }).click();
  await expect(page.locator("html")).not.toHaveClass(/dark/);
});

test("searching for a deal opens its contact’s deals section", async ({ page }) => {
  await signUp(page);
  await page.getByRole("button", { name: "Load sample data" }).click();
  await expect(page.getByRole("heading", { name: "Two people are waiting on you." })).toBeVisible();
  await page.keyboard.press("ControlOrMeta+k");
  await page.getByPlaceholder("Search clients, run a command, or ask a question…").fill("Online ordering site");
  await page.getByRole("option", { name: /Online ordering site.*Priya Raman/ }).click();
  await expect(page).toHaveURL(/\/contacts\/[0-9a-f-]{36}#deals-h$/);
  await expect(page.getByRole("heading", { name: "Deals", exact: true })).toBeInViewport();
});
