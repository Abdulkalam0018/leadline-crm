// Runs the real drizzle + libsql path against a throwaway database file.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const dir = mkdtempSync(join(tmpdir(), "leadline-test-"));
process.env.DATABASE_URL = `file:${join(dir, "test.db")}`;

let createUserIfNew: typeof import("@/lib/users").createUserIfNew;

beforeAll(async () => {
  const { db } = await import("@/db");
  const { migrate } = await import("drizzle-orm/libsql/migrator");
  await migrate(db, { migrationsFolder: "./drizzle" });
  ({ createUserIfNew } = await import("@/lib/users"));
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

const user = (email: string) => ({
  id: crypto.randomUUID(),
  name: "Ana",
  email,
  passwordHash: "x",
});

describe("createUserIfNew", () => {
  it("creates a new user and refuses a taken email without throwing", async () => {
    expect(await createUserIfNew(user("ana@test.example"))).toBe(true);
    expect(await createUserIfNew(user("ana@test.example"))).toBe(false);
  });

  it("lets exactly one of two simultaneous sign-ups win", async () => {
    const results = await Promise.all([
      createUserIfNew(user("race@test.example")),
      createUserIfNew(user("race@test.example")),
    ]);
    expect(results.filter(Boolean)).toHaveLength(1);
  });
});
