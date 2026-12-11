import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, expect, it } from "vitest";
import { eq } from "drizzle-orm";

const dir = mkdtempSync(join(tmpdir(), "leadline-data-"));
process.env.DATABASE_URL = `file:${join(dir, "test.db")}`;
const userId = crypto.randomUUID();
const otherId = crypto.randomUUID();
let db: typeof import("@/db").db;
let schema: typeof import("@/db").schema;
let listContacts: typeof import("@/lib/data").listContacts;
let seedSampleData: typeof import("@/lib/sample-data").seedSampleData;

beforeAll(async () => {
  ({ db, schema } = await import("@/db"));
  const { migrate } = await import("drizzle-orm/libsql/migrator");
  await migrate(db, { migrationsFolder: "./drizzle" });
  ({ listContacts } = await import("@/lib/data"));
  ({ seedSampleData } = await import("@/lib/sample-data"));
  await db.insert(schema.users).values([
    { id: userId, name: "Owner", email: "owner@example.test", passwordHash: "x" },
    { id: otherId, name: "Other", email: "other@example.test", passwordHash: "x" },
  ]);
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

it("batches sample data while preserving contact summaries and tenant isolation", async () => {
  await seedSampleData(userId, "2030-06-01");
  await seedSampleData(otherId, "2030-06-01");
  const all = await listContacts(userId);
  expect(all).toHaveLength(8);
  const priya = all.find((contact) => contact.name === "Priya Raman");
  expect(priya).toMatchObject({ openDealCount: 1, openValueMinor: 680000, nextFollowUp: { title: "Ask Priya if proposal v2 works", dueOn: "2030-06-01" } });
  const marcus = all.find((contact) => contact.name === "Marcus Lindqvist");
  expect(marcus).toMatchObject({ openDealCount: 1, openValueMinor: 950000 });
  expect(await listContacts(userId, "NORTHWIND")).toHaveLength(1);
  expect((await db.select().from(schema.contacts).where(eq(schema.contacts.userId, otherId)))).toHaveLength(8);
});
