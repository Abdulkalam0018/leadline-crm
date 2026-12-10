import { z } from "zod";
import { STAGES } from "@/db/schema";
import { CURRENCIES } from "./money";
import { isIsoDate } from "./dates";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional()
    .transform((v) => v ?? null);

export const signUpSchema = z.object({
  name: z.string().trim().min(1, "Enter your name.").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(200),
  password: z
    .string()
    .min(8, "Use at least 8 characters for your password.")
    .max(200, "That password is too long."),
  currency: z.enum(CURRENCIES).default("USD"),
  timeZone: z.string().max(80).default("UTC"),
});

export const logInSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

export const contactSchema = z.object({
  name: z.string().trim().min(1, "Give the contact a name.").max(120),
  email: z
    .string()
    .trim()
    .max(200)
    .refine((v) => v === "" || z.string().email().safeParse(v).success, "That email address doesn't look right.")
    .transform((v) => (v === "" ? null : v.toLowerCase()))
    .optional()
    .transform((v) => v ?? null),
  phone: optionalText(40),
  company: optionalText(120),
  role: optionalText(120),
});

export const dealSchema = z.object({
  contactId: z.string().uuid("Pick a contact for this deal."),
  title: z.string().trim().min(1, "Give the deal a name.").max(160),
  value: z.string().max(30).default(""),
  stage: z.enum(STAGES).default("lead"),
});

export const noteSchema = z.object({
  contactId: z.string().uuid(),
  body: z.string().trim().min(1, "Write something before saving the note.").max(5000),
});

export const followUpSchema = z.object({
  contactId: z.string().uuid(),
  title: z.string().trim().min(1, "Say what the follow-up is.").max(200),
  dueOn: z.string().refine(isIsoDate, "Pick a due date."),
});

export const stageSchema = z.object({
  dealId: z.string().uuid(),
  stage: z.enum(STAGES),
});

export type FieldErrors = Record<string, string>;

export function fieldErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

export function formToObject(formData: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  // Server actions can be called with anything; a non-form argument just fails validation.
  if (!(formData instanceof FormData)) return out;
  for (const [k, v] of formData.entries()) if (typeof v === "string") out[k] = v;
  return out;
}
