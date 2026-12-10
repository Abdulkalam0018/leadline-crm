"use server";

import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { parseMoneyToMinor } from "@/lib/money";
import { seedSampleData } from "@/lib/sample-data";
import { addDays, todayIn } from "@/lib/dates";
import {
  contactSchema,
  dealSchema,
  fieldErrors,
  followUpSchema,
  formToObject,
  noteSchema,
  stageSchema,
  type FieldErrors,
} from "@/lib/validation";

export type FormState =
  | { ok?: boolean; errors?: FieldErrors; values?: Record<string, string>; message?: string }
  | undefined;

const { contacts, deals, notes, followUps } = schema;

async function ownedContact(userId: string, contactId: string) {
  return db.query.contacts.findFirst({
    where: and(eq(contacts.id, contactId), eq(contacts.userId, userId)),
  });
}

function refreshAll(contactId?: string) {
  revalidatePath("/today");
  revalidatePath("/pipeline");
  revalidatePath("/contacts");
  if (contactId) revalidatePath(`/contacts/${contactId}`);
}

// ---------- contacts ----------

export async function createContact(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const raw = formToObject(formData);
  const parsed = contactSchema.safeParse(raw);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values: raw };

  const id = crypto.randomUUID();
  await db.insert(contacts).values({ id, userId: user.id, ...parsed.data });
  refreshAll();
  redirect(`/contacts/${id}`);
}

export async function updateContact(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const raw = formToObject(formData);
  const contactId = raw.contactId ?? "";
  if (!(await ownedContact(user.id, contactId))) return { message: "That contact no longer exists." };

  const parsed = contactSchema.safeParse(raw);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values: raw };

  await db
    .update(contacts)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(and(eq(contacts.id, contactId), eq(contacts.userId, user.id)));
  refreshAll(contactId);
  return { ok: true, message: "Contact saved." };
}

export async function deleteContact(formData: FormData) {
  const user = await requireUser();
  if (!(formData instanceof FormData)) return;
  const contactId = String(formData.get("contactId") ?? "");
  await db.delete(contacts).where(and(eq(contacts.id, contactId), eq(contacts.userId, user.id)));
  refreshAll();
  redirect("/contacts");
}

// ---------- deals ----------

export async function createDeal(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const raw = formToObject(formData);
  const parsed = dealSchema.safeParse(raw);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values: raw };

  const valueMinor = parseMoneyToMinor(parsed.data.value);
  if (valueMinor === null) return { errors: { value: "Enter an amount like 2500 or 2500.50." }, values: raw };
  if (!(await ownedContact(user.id, parsed.data.contactId))) {
    return { errors: { contactId: "Pick a contact for this deal." }, values: raw };
  }

  await db.insert(deals).values({
    userId: user.id,
    contactId: parsed.data.contactId,
    title: parsed.data.title,
    stage: parsed.data.stage,
    valueMinor,
  });
  refreshAll(parsed.data.contactId);
  return { ok: true, message: "Deal added." };
}

export async function moveDeal(dealId: string, stage: string): Promise<{ ok: boolean; message?: string }> {
  const user = await requireUser();
  if (typeof dealId !== "string" || typeof stage !== "string") return { ok: false, message: "That stage isn't valid." };
  const parsed = stageSchema.safeParse({ dealId, stage });
  if (!parsed.success) return { ok: false, message: "That stage isn't valid." };

  const result = await db
    .update(deals)
    .set({ stage: parsed.data.stage, stageChangedAt: new Date() })
    .where(and(eq(deals.id, parsed.data.dealId), eq(deals.userId, user.id)))
    .returning({ contactId: deals.contactId });
  if (result.length === 0) return { ok: false, message: "That deal no longer exists." };
  refreshAll(result[0].contactId);
  return { ok: true };
}

export async function deleteDeal(formData: FormData) {
  const user = await requireUser();
  if (!(formData instanceof FormData)) return;
  const dealId = String(formData.get("dealId") ?? "");
  const result = await db
    .delete(deals)
    .where(and(eq(deals.id, dealId), eq(deals.userId, user.id)))
    .returning({ contactId: deals.contactId });
  refreshAll(result[0]?.contactId);
}

// ---------- notes ----------

export async function addNote(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const raw = formToObject(formData);
  const parsed = noteSchema.safeParse(raw);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values: raw };
  if (!(await ownedContact(user.id, parsed.data.contactId))) return { message: "That contact no longer exists." };

  await db.insert(notes).values({ userId: user.id, ...parsed.data });
  await db
    .update(contacts)
    .set({ updatedAt: new Date() })
    .where(and(eq(contacts.id, parsed.data.contactId), eq(contacts.userId, user.id)));
  refreshAll(parsed.data.contactId);
  return { ok: true };
}

export async function deleteNote(formData: FormData) {
  const user = await requireUser();
  if (!(formData instanceof FormData)) return;
  const noteId = String(formData.get("noteId") ?? "");
  const result = await db
    .delete(notes)
    .where(and(eq(notes.id, noteId), eq(notes.userId, user.id)))
    .returning({ contactId: notes.contactId });
  refreshAll(result[0]?.contactId);
}

// ---------- follow-ups ----------

export async function addFollowUp(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const raw = formToObject(formData);
  const parsed = followUpSchema.safeParse(raw);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values: raw };
  if (!(await ownedContact(user.id, parsed.data.contactId))) return { message: "That contact no longer exists." };

  await db.insert(followUps).values({ userId: user.id, ...parsed.data });
  refreshAll(parsed.data.contactId);
  return { ok: true, message: "Follow-up scheduled." };
}

export async function setFollowUpDone(followUpId: string, done: boolean) {
  const user = await requireUser();
  if (typeof followUpId !== "string" || typeof done !== "boolean") return { ok: false };
  const result = await db
    .update(followUps)
    .set({ doneAt: done ? new Date() : null })
    .where(and(eq(followUps.id, followUpId), eq(followUps.userId, user.id)))
    .returning({ contactId: followUps.contactId });
  refreshAll(result[0]?.contactId);
  return { ok: result.length > 0 };
}

export async function deleteFollowUp(formData: FormData) {
  const user = await requireUser();
  if (!(formData instanceof FormData)) return;
  const followUpId = String(formData.get("followUpId") ?? "");
  const result = await db
    .delete(followUps)
    .where(and(eq(followUps.id, followUpId), eq(followUps.userId, user.id)))
    .returning({ contactId: followUps.contactId });
  refreshAll(result[0]?.contactId);
}

// ---------- sample data ----------

// Users whose sample data is being written right now, so a double click can't seed twice.
const seeding = new Set<string>();

export async function loadSampleData() {
  const user = await requireUser();
  if (seeding.has(user.id)) return;
  seeding.add(user.id);
  try {
    const existing = await db.query.contacts.findFirst({ where: eq(contacts.userId, user.id) });
    if (!existing) await seedSampleData(user.id, todayIn(user.timeZone));
  } finally {
    seeding.delete(user.id);
  }
  refreshAll();
}

/** Moves an open follow-up to `days` from today in the user's time zone. */
export async function snoozeFollowUp(followUpId: string, days: number) {
  const user = await requireUser();
  if (typeof followUpId !== "string" || !Number.isInteger(days) || days < 1 || days > 90) return { ok: false };
  const result = await db
    .update(followUps)
    .set({ dueOn: addDays(todayIn(user.timeZone), days) })
    .where(and(eq(followUps.id, followUpId), eq(followUps.userId, user.id), isNull(followUps.doneAt)))
    .returning({ contactId: followUps.contactId, dueOn: followUps.dueOn });
  refreshAll(result[0]?.contactId);
  return { ok: result.length > 0, dueOn: result[0]?.dueOn };
}
