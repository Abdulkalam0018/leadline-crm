import { describe, expect, it } from "vitest";
import { contactSchema, dealSchema, fieldErrors, followUpSchema, signUpSchema } from "@/lib/validation";

describe("sign-up validation", () => {
  it("normalises email and requires a real password", () => {
    const ok = signUpSchema.parse({ name: " Ana ", email: " Ana@Example.COM ", password: "longenough" });
    expect(ok.email).toBe("ana@example.com");
    expect(ok.name).toBe("Ana");
    expect(ok.currency).toBe("USD");
    const bad = signUpSchema.safeParse({ name: "", email: "nope", password: "short" });
    expect(bad.success).toBe(false);
    if (!bad.success) {
      const e = fieldErrors(bad.error);
      expect(Object.keys(e).sort()).toEqual(["email", "name", "password"]);
    }
  });
});

describe("contact validation", () => {
  it("turns blank optional fields into null", () => {
    const c = contactSchema.parse({ name: "Jo", email: "", phone: "  ", company: "Acme" });
    expect(c).toEqual({ name: "Jo", email: null, phone: null, company: "Acme", role: null });
  });
  it("rejects a malformed email", () => {
    expect(contactSchema.safeParse({ name: "Jo", email: "jo@" }).success).toBe(false);
  });
});

describe("deal and follow-up validation", () => {
  it("needs a real contact id and stage", () => {
    expect(dealSchema.safeParse({ contactId: "x", title: "Site" }).success).toBe(false);
    expect(
      dealSchema.safeParse({ contactId: crypto.randomUUID(), title: "Site", stage: "maybe" }).success,
    ).toBe(false);
    expect(dealSchema.parse({ contactId: crypto.randomUUID(), title: "Site" }).stage).toBe("lead");
  });
  it("needs a valid due date", () => {
    const id = crypto.randomUUID();
    expect(followUpSchema.safeParse({ contactId: id, title: "Call", dueOn: "2026-02-30" }).success).toBe(false);
    expect(followUpSchema.safeParse({ contactId: id, title: "Call", dueOn: "2026-02-27" }).success).toBe(true);
  });
});
