import { z } from "zod";
import { MAX_QUESTION_CHARS, MAX_SENT_ANSWER_CHARS, MAX_TURNS } from "./chat-history";

// Kept apart from chat-history.ts so the browser bundle doesn't carry zod.
/** What /api/assistant accepts. Built from the same limits cleanHistory uses. */
export const chatRequestSchema = z.object({
  messages: z
    .array(
      z.discriminatedUnion("role", [
        z.object({ role: z.literal("user"), content: z.string().trim().min(1).max(MAX_QUESTION_CHARS) }),
        z.object({ role: z.literal("assistant"), content: z.string().trim().min(1).max(MAX_SENT_ANSWER_CHARS + 1) /* +1 for the "…" cleanHistory adds; trim() only shortens */ }),
      ]),
    )
    .min(1)
    .max(MAX_TURNS)
    .refine((m) => m[0].role === "user" && m[m.length - 1].role === "user", "The conversation must start and end with a question."),
});

