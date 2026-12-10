"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { AiError, briefContact, draftEmail, extractCapture } from "@/lib/ai";
import type { Brief, Capture, Email } from "@/lib/ai-prompts";
import { contactContext } from "@/lib/data";
import { addDays, isIsoDate, todayIn } from "@/lib/dates";
import { aiGuard } from "@/lib/ai-guard";
import { contactSchema, fieldErrors, formToObject, type FieldErrors } from "@/lib/validation";
import { parseMoneyToMinor } from "@/lib/money";

type AiResult<T> = { ok: true; data: T } | { ok: false; message: string };

async function guard(userId: string): Promise<string | null> {
  return aiGuard(userId);
}

function failure(error: unknown): { ok: false; message: string } {
  if (error instanceof AiError) return { ok: false, message: error.message };
  console.error(error);
  return { ok: false, message: "Something went wrong. Try again." };
}

// ---------- quick capture: paste text, get a contact ----------

export async function runCapture(text: string): Promise<AiResult<Capture>> {
  const user = await requireUser();
  if (typeof text !== "string") return { ok: false, message: "Paste some text first." };
  const trimmed = text.trim();
  if (trimmed.length < 10) return { ok: false, message: "Paste a bit more text: an email, a note or a signature." };
  if (trimmed.length > 8000) return { ok: false, message: "That's too long. Paste under 8,000 characters." };
  const limited = await guard(user.id);
  if (limited) return { ok: false, message: limited };
  try {
    return { ok: true, data: await extractCapture(trimmed, todayIn(user.timeZone)) };
  } catch (e) {
    return failure(e);
  }
}

const saveCaptureSchema = z.object({
  name: z.string().optional().default(""),
  email: z.string().optional().default(""),
  phone: z.string().optional().default(""),
  company: z.string().optional().default(""),
  role: z.string().optional().default(""),
  note: z.string().trim().max(5000).optional().default(""),
  dealTitle: z.string().trim().max(160).optional().default(""),
  dealValue: z.string().max(30).optional().default(""),
  followUpTitle: z.string().trim().max(200).optional().default(""),
  followUpDueOn: z.string().optional().default(""),
});

export type CaptureSaveState = { errors?: FieldErrors; values?: Record<string, string> } | undefined;

export async function saveCapture(_prev: CaptureSaveState, formData: FormData): Promise<CaptureSaveState> {
  const user = await requireUser();
  const raw = formToObject(formData);
  const fieldsResult = saveCaptureSchema.safeParse(raw);
  if (!fieldsResult.success) return { errors: { name: "Give the contact a name." }, values: raw };
  const fields = fieldsResult.data;

  const contact = contactSchema.safeParse(fields);
  if (!contact.success) return { errors: fieldErrors(contact.error), values: raw };

  const errors: FieldErrors = {};
  const valueMinor = fields.dealTitle ? parseMoneyToMinor(fields.dealValue) : 0;
  if (fields.dealTitle && valueMinor === null) errors.dealValue = "Enter an amount like 2500.";
  if (fields.followUpTitle && !isIsoDate(fields.followUpDueOn)) errors.followUpDueOn = "Pick a due date.";
  if (Object.keys(errors).length) return { errors, values: raw };

  const contactId = crypto.randomUUID();
  await db.transaction(async (tx) => {
    await tx.insert(schema.contacts).values({ id: contactId, userId: user.id, ...contact.data });
    if (fields.note) {
      await tx.insert(schema.notes).values({ userId: user.id, contactId, body: fields.note });
    }
    if (fields.dealTitle) {
      await tx.insert(schema.deals).values({
        userId: user.id,
        contactId,
        title: fields.dealTitle,
        valueMinor: valueMinor ?? 0,
      });
    }
    if (fields.followUpTitle) {
      await tx.insert(schema.followUps).values({
        userId: user.id,
        contactId,
        title: fields.followUpTitle,
        dueOn: fields.followUpDueOn,
      });
    }
  });
  revalidatePath("/today");
  revalidatePath("/pipeline");
  revalidatePath("/contacts");
  redirect(`/contacts/${contactId}`);
}

// ---------- relationship brief ----------

export async function runBrief(contactId: string): Promise<AiResult<Brief>> {
  const user = await requireUser();
  if (typeof contactId !== "string") return { ok: false, message: "That contact no longer exists." };
  const ctx = await contactContext(user, contactId);
  if (!ctx) return { ok: false, message: "That contact no longer exists." };
  const limited = await guard(user.id);
  if (limited) return { ok: false, message: limited };
  try {
    const brief = await briefContact(ctx);
    // Keep a suggested date sensible even if the model returns something odd.
    if (brief.followUp && (!isIsoDate(brief.followUp.dueOn) || brief.followUp.dueOn < ctx.todayIso)) {
      brief.followUp.dueOn = addDays(ctx.todayIso, 2);
    }
    return { ok: true, data: brief };
  } catch (e) {
    return failure(e);
  }
}

// ---------- email draft ----------

export async function runEmailDraft(contactId: string, intent: string): Promise<AiResult<Email>> {
  const user = await requireUser();
  if (typeof contactId !== "string" || typeof intent !== "string") {
    return { ok: false, message: "Say what the email should do." };
  }
  const goal = intent.trim();
  if (goal.length < 3) return { ok: false, message: "Say what the email should do, e.g. “chase the proposal”." };
  const ctx = await contactContext(user, contactId);
  if (!ctx) return { ok: false, message: "That contact no longer exists." };
  const limited = await guard(user.id);
  if (limited) return { ok: false, message: limited };
  try {
    return { ok: true, data: await draftEmail(ctx, goal) };
  } catch (e) {
    return failure(e);
  }
}
