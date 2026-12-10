import { describe, expect, it } from "vitest";
import { buildActivity } from "@/lib/activity";

const at = (s: string) => new Date(`${s}T12:00:00Z`);

describe("buildActivity", () => {
  it("merges events newest first and tells creation apart from stage moves", () => {
    const items = buildActivity({
      contacts: [{ id: "c1", name: "Ana", createdAt: at("2026-06-01") }],
      notes: [{ id: "n1", contactId: "c1", contactName: "Ana", body: "x".repeat(100), createdAt: at("2026-06-03") }],
      deals: [
        { id: "d1", contactId: "c1", title: "Site", stage: "won", createdAt: at("2026-06-02"), stageChangedAt: at("2026-06-05") },
        { id: "d2", contactId: "c1", title: "Logo", stage: "lead", createdAt: at("2026-06-04"), stageChangedAt: at("2026-06-04") },
      ],
      done: [{ id: "f1", contactId: "c1", contactName: "Ana", title: "Call", doneAt: at("2026-06-06") }],
    });
    expect(items.map((i) => i.text)).toEqual([
      "Done: Call (Ana)",
      "Won Site",
      "New deal: Logo",
      `Note on Ana: ${"x".repeat(70)}…`,
      "New deal: Site",
      "Added Ana",
    ]);
  });

  it("respects the limit", () => {
    const contacts = Array.from({ length: 20 }, (_, i) => ({ id: `c${i}`, name: `P${i}`, createdAt: at("2026-06-01") }));
    expect(buildActivity({ contacts, notes: [], deals: [], done: [] }, 5)).toHaveLength(5);
  });
});
