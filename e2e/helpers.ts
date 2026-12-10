import { expect, type Page } from "@playwright/test";

export function uniqueEmail(tag: string) {
  return `${tag}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@test.example`;
}

export async function signUp(page: Page, name = "Test User", email = uniqueEmail("user")) {
  await page.goto("/signup");
  await page.getByLabel("Your name").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("correct-horse-42");
  await page.getByRole("button", { name: "Create account" }).click();
  await page.waitForURL("**/today");
  return email;
}

export async function addContact(page: Page, name: string, extra: { email?: string; company?: string } = {}) {
  await page.goto("/contacts/new");
  await page.getByLabel("Name").fill(name);
  if (extra.email) await page.getByLabel("Email").fill(extra.email);
  if (extra.company) await page.getByLabel("Company").fill(extra.company);
  await page.getByRole("button", { name: "Add contact" }).click();
  await page.waitForURL(/\/contacts\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
  return page.url();
}

/** Today's date in the browser's time zone (the config pins Europe/London). */
export async function browserToday(page: Page): Promise<string> {
  return page.evaluate(() => new Intl.DateTimeFormat("en-CA").format(new Date()));
}
