// Runs crmSnapshot against a real SQLite database through the app's own drizzle client.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const dir = mkdtempSync(join(tmpdir(), "leadline-snap-"));
process.env.DATABASE_URL = `file:${join(dir, "test.db")}`;

type Mod = typeof import("@/lib/data");
let crmSnapshot: Mod["crmSnapshot"];
let capSnapshot: Mod["capSnapshot"];
const me = { id: crypto.randomUUID(), name: "Sam", email: "s@x.example", currency: "USD", timeZone: "UTC", isDemo: false };
const other = crypto.randomUUID();
const DAY = 86_400_000;

beforeAll(async () => {
  const { db, schema } = await import("@/db");
  const { migrate } = await import("drizzle-orm/libsql/migrator");
  await migrate(db, { migrationsFolder: "./drizzle" });
  ({ crmSnapshot, capSnapshot } = await import("@/lib/data"));

  await db.insert(schema.users).values([
    { id: me.id, name: "Sam", email: "s@x.example", passwordHash: "x" },
    { id: other, name: "Other", email: "o@x.example", passwordHash: "x" },
  ]);
  const now = Date.now();
  const [heavy, light, quiet, theirs] = ["Heavy Client", "Light Client", "Quiet Client", "Their Client"].map((name) => ({
    id: crypto.randomUUID(),
    name,
  }));
  await db.insert(schema.contacts).values([
    { ...heavy, userId: me.id, updatedAt: new Date(now) },
    { ...light, userId: me.id, updatedAt: new Date(now - DAY) },
    { ...quiet, userId: me.id, updatedAt: new Date(now - 2 * DAY) },
    { ...theirs, userId: other },
  ]);
  // The heavy client has far more of everything than the per-client limits.
  await db.insert(schema.deals).values(
    Array.from({ length: 40 }, (_, i) => ({ userId: me.id, contactId: heavy.id, title: `Deal ${i}`, valueMinor: 100, stageChangedAt: new Date(now - i * DAY) })),
  );
  await db.insert(schema.followUps).values(
    Array.from({ length: 40 }, (_, i) => ({ userId: me.id, contactId: heavy.id, title: `Task ${i}`, dueOn: `2030-01-${String((i % 28) + 1).padStart(2, "0")}` })),
  );
  await db.insert(schema.notes).values(
    Array.from({ length: 700 }, (_, i) => ({ userId: me.id, contactId: heavy.id, body: `Heavy note ${i}`, createdAt: new Date(now - (700 - i) * 60_000) })),
  );
  await db.insert(schema.deals).values({ userId: me.id, contactId: light.id, title: "Light deal", valueMinor: 500 });
  await db.insert(schema.notes).values({ userId: me.id, contactId: quiet.id, body: "Quiet note", createdAt: new Date(now - 30 * DAY) });
  await db.insert(schema.notes).values({ userId: other, contactId: theirs.id, body: "SECRET of another user" });
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

function block(text: string, name: string): string {
  const start = text.indexOf(`<client name="${name}"`);
  return text.slice(start, text.indexOf("</client>", start));
}

describe("crmSnapshot", () => {
  it("limits each client separately, so a busy client can't crowd out the others", async () => {
    const text = await crmSnapshot(me);
    const heavy = block(text, "Heavy Client");
    expect(heavy.match(/ deal: /g)).toHaveLength(25);
    expect(heavy.match(/ follow-up /g)).toHaveLength(25);
    expect(heavy.match(/\n  note /g)).toHaveLength(6); // note lines (bodies also contain "note")
    expect(heavy).toContain("Heavy note 699"); // the newest notes
    expect(heavy).not.toContain("Heavy note 693");
    expect(heavy).toContain("Deal 0,"); // the latest deals
    expect(block(text, "Light Client")).toContain("Light deal");
    expect(block(text, "Quiet Client")).toContain("Quiet note"); // not starved by 700 newer notes elsewhere
  });

  it("never includes another user's data", async () => {
    const text = await crmSnapshot(me);
    expect(text).not.toContain("Their Client");
    expect(text).not.toContain("SECRET");
  });

  it("is empty for a user with no clients", async () => {
    expect(await crmSnapshot({ ...me, id: other + "-none" })).toBe("");
  });
});

describe("capSnapshot", () => {
  const client = (n: number, size: number) => `<client name="C${n}">\n  note: ${"x".repeat(size)}\n</client>`;
  it("cuts between clients when it can", () => {
    const text = [client(1, 100), client(2, 100), client(3, 100)].join("\n");
    const out = capSnapshot(text, 300);
    expect(out).toContain("C2");
    expect(out).not.toContain("C3");
    expect(out.endsWith("(more clients not shown)")).toBe(true);
  });
  it("still keeps data when the first client alone is over the limit", () => {
    const out = capSnapshot(`<client name="Big">\n${Array.from({ length: 100 }, (_, i) => `  line ${i}`).join("\n")}\n</client>`, 200);
    expect(out).toContain("line 1");
    expect(out.length).toBeLessThan(260);
  });
});
