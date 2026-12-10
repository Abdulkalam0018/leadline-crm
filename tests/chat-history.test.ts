import { describe, expect, it } from "vitest";
import { MAX_SENT_ANSWER_CHARS, cleanHistory, type ChatTurn } from "@/lib/chat-history";
import { chatRequestSchema } from "@/lib/chat-schema";

const u = (content: string): ChatTurn => ({ role: "user", content });
const a = (content: string): ChatTurn => ({ role: "assistant", content });

describe("cleanHistory", () => {
  it("drops an empty answer and the question it never answered (Stop before the first word)", () => {
    expect(cleanHistory([u("one"), a("ans"), u("abandoned"), a(""), u("two")])).toEqual([u("one"), a("ans"), u("two")]);
  });
  it("shortens very long answers in what is sent", () => {
    const out = cleanHistory([u("q"), a("x".repeat(20000)), u("again")]);
    expect(out[1].content.length).toBe(MAX_SENT_ANSWER_CHARS + 1);
  });
  it("keeps at most 20 turns and always starts with a question", () => {
    const turns: ChatTurn[] = [];
    for (let i = 0; i < 11; i++) turns.push(u(`q${i}`), a(`a${i}`));
    turns.push(u("last"));
    const out = cleanHistory(turns);
    expect(out.length).toBeLessThanOrEqual(20);
    expect(out[0].role).toBe("user");
    expect(out[out.length - 1]).toEqual(u("last"));
  });
});

describe("what the client sends is what the server accepts", () => {
  it.each([
    ["a single question", [u("hi")]],
    ["after Stop", [u("one"), a(""), u("two")]],
    ["after a very long answer", [u("q"), a("y".repeat(30000)), u("again")]],
    ["after a long conversation", Array.from({ length: 31 }, (_, i) => (i % 2 ? a(`a${i}`) : u(`q${i}`)))],
  ])("%s", (_name, turns) => {
    expect(chatRequestSchema.safeParse({ messages: cleanHistory(turns as ChatTurn[]) }).success).toBe(true);
  });

  it("still rejects what the client never sends", () => {
    expect(chatRequestSchema.safeParse({ messages: [a("hi")] }).success).toBe(false);
    expect(chatRequestSchema.safeParse({ messages: [u("x".repeat(4001))] }).success).toBe(false);
  });
});
