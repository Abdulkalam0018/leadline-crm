import type { z } from "zod";
import { chatRequestSchema as bodySchema } from "@/lib/chat-schema";
import { getCurrentUser } from "@/lib/auth";
import { aiGuard } from "@/lib/ai-guard";
import { AiError, assistantSystemPrompt, streamAssistant } from "@/lib/ai";
import { crmSnapshot } from "@/lib/data";
import { todayIn } from "@/lib/dates";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Log in to use the assistant." }, { status: 401 });

  let body: z.infer<typeof bodySchema>;
  try {
    const parsed = bodySchema.safeParse(await request.json());
    if (!parsed.success) return Response.json({ error: "That message couldn't be sent." }, { status: 400 });
    body = parsed.data;
  } catch {
    return Response.json({ error: "That message couldn't be sent." }, { status: 400 });
  }

  const limited = aiGuard(user.id);
  if (limited) return Response.json({ error: limited }, { status: 429 });

  const system = assistantSystemPrompt(await crmSnapshot(user), todayIn(user.timeZone), user.name, user.currency);
  const chunks = streamAssistant(body.messages, system);

  // Pull the first chunk before answering, so setup failures become a clean JSON error.
  let first: IteratorResult<string>;
  try {
    first = await chunks.next();
  } catch (error) {
    const message = error instanceof AiError ? error.message : "Something went wrong. Try again.";
    return Response.json({ error: message }, { status: 502 });
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      if (!first.done) controller.enqueue(encoder.encode(first.value));
      try {
        for await (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
      } finally {
        controller.close();
      }
    },
    async cancel() {
      await chunks.return(undefined);
    },
  });
  return new Response(stream, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}
