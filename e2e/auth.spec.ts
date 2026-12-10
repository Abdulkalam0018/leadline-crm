import { expect, test } from "@playwright/test";
import { signUp, uniqueEmail } from "./helpers";

test("signed-out visitors are sent to log in", async ({ page }) => {
  for (const path of ["/today", "/pipeline", "/contacts"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/login$/);
  }
});

test("sign up, log out, log back in", async ({ page }) => {
  const email = await signUp(page, "Ana Silva");
  await expect(page.getByRole("heading", { name: "Welcome, Ana." })).toBeVisible();

  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("menuitem", { name: "Log out" }).click();
  await expect(page).toHaveURL("/");

  await page.goto("/login");
  await page.getByLabel("Email").fill(email.toUpperCase()); // emails are case-insensitive
  await page.getByLabel("Password").fill("correct-horse-42");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL(/\/today$/);
});

test("wrong password and duplicate email show clear errors", async ({ page, browser }) => {
  const email = await signUp(page);

  const other = await browser.newPage();
  await other.goto("/login");
  await other.getByLabel("Email").fill(email);
  await other.getByLabel("Password").fill("wrong-password");
  await other.getByRole("button", { name: "Log in" }).click();
  await expect(other.getByText("That email and password don't match an account.")).toBeVisible();

  await other.goto("/signup");
  await other.getByLabel("Your name").fill("Someone");
  await other.getByLabel("Email").fill(email);
  await other.getByLabel("Password").fill("another-pass-1");
  await other.getByRole("button", { name: "Create account" }).click();
  await expect(other.getByText("An account with this email already exists. Log in instead.")).toBeVisible();
  // What they typed is kept.
  await expect(other.getByLabel("Your name")).toHaveValue("Someone");
});

test("sign-up validates every field", async ({ page }) => {
  await page.goto("/signup");
  await page.getByLabel("Email").fill("not-an-email");
  await page.getByLabel("Password").fill("short");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Enter your name.")).toBeVisible();
  await expect(page.getByText("Enter a valid email address.")).toBeVisible();
  await expect(page.getByText("Use at least 8 characters for your password.")).toBeVisible();
});

test("a user cannot open another user's contact", async ({ browser }) => {
  const a = await browser.newPage();
  await signUp(a, "Owner", uniqueEmail("owner"));
  await a.goto("/contacts/new");
  await a.getByLabel("Name").fill("Secret Client");
  await a.getByRole("button", { name: "Add contact" }).click();
  await a.waitForURL(/\/contacts\/[0-9a-f-]{36}$/);
  const url = a.url();

  const b = await (await browser.newContext()).newPage();
  await signUp(b, "Intruder", uniqueEmail("intruder"));
  await b.goto(url);
  await expect(b.getByRole("heading", { name: "That page isn’t here." })).toBeVisible();
  await b.goto("/contacts");
  await expect(b.getByText("Secret Client")).toHaveCount(0);
});
