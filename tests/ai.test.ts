// Exercises the real request path in src/lib/ai.ts against a stubbed network, so the request
// shape and every error branch are checked without an API key or any spend.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AiError, draftEmail, resetAiClientForTests } from "@/lib/ai";
import type { ContactContext } from "@/lib/ai-prompts";

const ctx: ContactContext = {
  todayIso: "2026-12-10",
  senderName: "Sam",
  currency: "USD",
  contact: { name: "Ana B", email: null, company: null, role: null },
  deals: [],
  notes: [],
  followUps: [],
};

type Captured = { url: string; headers: Headers; body: Record<string, unknown> };
let captured: Captured | null = null;

function reply(message: Record<string, unknown>, status = 200) {
  // The SDK keeps the fetch it was built with, so build a fresh client for each stubbed reply.
  resetAiClientForTests();
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    captured = { url: String(url), headers: new Headers(init.headers), body: JSON.parse(String(init.body)) };
    const base = {
      id: "msg_1",
      type: "message",
      role: "assistant",
      model: "claude-opus-5-5",
      stop_sequence: null,
      usage: { input_tokens: 1, output_tokens: 1 },
    };
    return new Response(JSON.stringify(status === 200 ? { ...base, ...message } : message), {
      status,
      headers: { "content-type": "application/json", "request-id": "req_1" },
    });
  });
}

async function failure(): Promise<AiError> {
  try {
    await draftEmail(ctx, "chase the proposal");
  } catch (e) {
    return e as AiError;
  }
  throw new Error("expected draftEmail to fail");
}

beforeEach(() => {
  vi.stubEnv("ANTHROPIC_API_KEY", "sk-ant-test");
  vi.stubEnv("LEADLINE_AI_MOCK", "");
  resetAiClientForTests();
  captured = null;
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("Claude request", () => {
  it("sends structured-output, fallback and effort settings and parses the answer", async () => {
    reply({ stop_reason: "end_turn", content: [{ type: "text", text: '{"subject":"Hi","body":"Hello Ana"}' }] });
    await expect(draftEmail(ctx, "chase the proposal")).resolves.toEqual({ subject: "Hi", body: "Hello Ana" });

    expect(captured!.url).toMatch(/\/v1\/messages/);
    expect(captured!.headers.get("anthropic-beta")).toContain("server-side-fallback-2026-07-01");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- free-form request JSON
    const body = captured!.body as Record<string, any>;
    expect(body.model).toBe("claude-opus-5-5");
    expect(body.fallbacks).toBe("default");
    expect(body.output_config.effort).toBe("low");
    expect(body.output_config.format.type).toBe("json_schema");
    expect(body.output_config.format.schema.properties).toHaveProperty("subject");
    expect(body.messages[0].content).toContain("<what_the_email_should_do>");
  });

  it("honours AI_MODEL", async () => {
    vi.stubEnv("AI_MODEL", "claude-sonnet-5-5");
    vi.resetModules();
    const fresh = await import("@/lib/ai");
    reply({ stop_reason: "end_turn", content: [{ type: "text", text: '{"subject":"a","body":"b"}' }] });
    await fresh.draftEmail(ctx, "chase");
    expect((captured!.body as Record<string, unknown>).model).toBe("claude-sonnet-5-5");
  });
});

describe("Claude error handling", () => {
  it("reports a refusal as declined, even when it has text", async () => {
    reply({ stop_reason: "refusal", content: [{ type: "text", text: "I can't help with that." }] });
    const e = await failure();
    expect(e.kind).toBe("refused");
    expect(e.message).toMatch(/declined/);
  });

  it("reports a cut-off answer as cut off", async () => {
    reply({ stop_reason: "max_tokens", content: [{ type: "text", text: '{"subject":"Hi","bo' }] });
    expect((await failure()).message).toMatch(/cut off/);
  });

  it("reports malformed JSON as incomplete", async () => {
    reply({ stop_reason: "end_turn", content: [{ type: "text", text: "not json" }] });
    expect((await failure()).message).toMatch(/incomplete/);
  });

  it("reports JSON of the wrong shape as incomplete", async () => {
    reply({ stop_reason: "end_turn", content: [{ type: "text", text: '{"subject":1}' }] });
    const e = await failure();
    expect(e.message).toMatch(/incomplete/);
  });

  it("uses only the answer after a fallback, ignoring the declined model's partial output", async () => {
    reply({
      stop_reason: "end_turn",
      content: [
        { type: "text", text: '{"subject":"Re' },
        { type: "fallback", trigger: "refusal", from: { model: "claude-opus-5-5" }, to: { model: "claude-opus-5" } },
        { type: "text", text: '{"subject":"Hi","body":"Hello"}' },
      ],
    });
    await expect(draftEmail(ctx, "chase")).resolves.toEqual({ subject: "Hi", body: "Hello" });
  });

  it("reports an overloaded service as busy", async () => {
    reply({ type: "error", error: { type: "overloaded_error", message: "Overloaded" } }, 529);
    vi.useFakeTimers({ shouldAdvanceTime: true, advanceTimeDelta: 1000 });
    const e = await failure();
    vi.useRealTimers();
    expect(e.kind).toBe("rate_limited");
  });

  it("reports a rejected key as a configuration problem", async () => {
    reply({ type: "error", error: { type: "authentication_error", message: "invalid x-api-key" } }, 401);
    const e = await failure();
    expect(e.kind).toBe("not_configured");
  });

  it("reports network failures as connection problems, not API errors", async () => {
    vi.stubGlobal("fetch", async () => {
      throw new TypeError("fetch failed");
    });
    // The SDK retries twice; keep the test fast by not waiting on its back-off.
    vi.useFakeTimers({ shouldAdvanceTime: true, advanceTimeDelta: 1000 });
    const e = await failure();
    vi.useRealTimers();
    expect(e.message).toMatch(/Couldn't reach the AI service/);
  });

  it("refuses to run without a key", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    expect((await failure()).kind).toBe("not_configured");
  });
});
