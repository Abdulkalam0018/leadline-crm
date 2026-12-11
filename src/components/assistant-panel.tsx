"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import remarkGfm from "remark-gfm";
import { toast } from "sonner";
import ReactMarkdown from "react-markdown";
import { ArrowUpIcon, ArrowUpRightIcon, CopyIcon, NotebookPenIcon, SquareIcon, Trash2Icon } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAppState } from "@/components/app-state";
import { cn } from "@/lib/utils";
import { cleanHistory, type ChatTurn } from "@/lib/chat-history";

type Turn = ChatTurn;

const SUGGESTIONS = [
  "Who should I follow up with first today?",
  "Which deals have gone quiet?",
  "How much could I close this month?",
  "Who should I follow up with this week?",
];

function mentionsName(answer: string, name: string) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, "u").test(answer);
}

export function AssistantPanel({ enabled, contacts }: { enabled: boolean; contacts: { id: string; name: string }[] }) {
  const { assistantOpen, setAssistantOpen, takePendingQuestion, pendingQuestion } = useAppState();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<{ message: string; question: string } | null>(null);
  const uniqueContacts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const { name } of contacts) counts.set(name, (counts.get(name) ?? 0) + 1);
    return contacts.filter((c) => c.name && counts.get(c.name) === 1);
  }, [contacts]);
  const abortRef = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [turns]);

  async function send(text: string, fromBox = true) {
    const question = text.trim();
    if (!question || streaming) return;
    setError(null);
    if (fromBox) setInput("");
    // What's on screen keeps every answer in full; only the request is trimmed.
    const shown: Turn[] = [...turns, { role: "user", content: question }];
    setTurns([...shown, { role: "assistant", content: "" }]);
    setStreaming(true);
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: cleanHistory(shown) }),
        signal: controller.signal,
      });
      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "The assistant couldn't answer. Try again.");
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let answer = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        answer += decoder.decode(value, { stream: true });
        setTurns([...shown, { role: "assistant", content: answer }]);
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") {
        setError({ message: (e as Error).message, question });
        setTurns(shown.slice(0, -1));
        if (fromBox) setInput(question);
        else setInput((current) => current || question);
      } else {
        // Stopped: keep whatever arrived, and drop the answer bubble if nothing did.
        setTurns((prev) => prev.filter((t, i) => !(i === prev.length - 1 && t.role === "assistant" && !t.content)));
      }
    } finally {
      setStreaming(false);
      abortRef.current = null;
    }
  }

  // A question handed over from ⌘K or a button elsewhere in the app. It waits while an answer
  // is still streaming, then goes out.
  useEffect(() => {
    if (assistantOpen && pendingQuestion && !streaming) {
      const q = takePendingQuestion();
      // eslint-disable-next-line react-hooks/set-state-in-effect -- starts the stream for a question passed in from outside
      if (q) void send(q, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assistantOpen, pendingQuestion, streaming]);

  return (
    <Sheet open={assistantOpen} onOpenChange={setAssistantOpen}>
      <SheetContent className="assistant-sheet flex flex-col gap-0 p-0">
        <SheetHeader className="border-b px-5 py-4">
          <SheetTitle className="editorial flex items-center gap-2 text-2xl">
            <NotebookPenIcon className="size-4 text-brand" /> Ask Leadline
          </SheetTitle>
          <SheetDescription>Answers come from your own clients, deals and notes.</SheetDescription>
        </SheetHeader>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4" aria-live="polite" aria-busy={streaming}>
          {!enabled && (
            <p className="rounded-lg bg-muted p-3 text-sm">
              AI features are off on this server. Add ANTHROPIC_API_KEY to turn on the assistant.
            </p>
          )}
          {enabled && turns.length === 0 && (
            <div className="space-y-6 py-6">
              <h2 className="editorial text-3xl">What would you like to know about your business?</h2>
              <div className="divide-y border-y">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => void send(s, false)}
                    className="flex w-full items-center justify-between gap-4 py-4 text-left text-sm hover:text-brand"
                  >
                    {s}
                    <ArrowUpRightIcon className="size-4 shrink-0 text-brand" />
                  </button>
                ))}
              </div>
            </div>
          )}
          {turns.map((t, i) => (
            <div key={i} className={cn("flex", t.role === "user" ? "justify-end" : "justify-start")}>
              {t.role === "user" ? (
                <p className="max-w-[85%] rounded-2xl rounded-br-md bg-primary px-3.5 py-2 text-sm text-primary-foreground">
                  {t.content}
                </p>
              ) : (
                <div
                  data-testid="assistant-answer"
                  className={cn(
                    "prose-chat min-w-0 max-w-full py-2.5 text-sm leading-relaxed",
                    streaming && i === turns.length - 1 && "ai-caret",
                  )}
                >
                  {t.content ? (
                    <ReactMarkdown remarkPlugins={[remarkGfm]} disallowedElements={["img", "a"]} unwrapDisallowed>
                      {t.content}
                    </ReactMarkdown>
                  ) : (
                    <span className="text-muted-foreground">Thinking…</span>
                  )}
                  {t.content && !(streaming && i === turns.length - 1) && (
                    <div className="mt-3 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        aria-label="Copy response"
                        className="text-muted-foreground"
                        onClick={() =>
                          navigator.clipboard
                            .writeText(t.content)
                            .then(() => toast("Response copied"))
                            .catch(() => toast.error("Select the response to copy it."))
                        }
                      >
                        <CopyIcon className="size-4" />
                      </button>
                      {uniqueContacts
                        .filter((c) => mentionsName(t.content, c.name))
                        .map((c) => (
                          <Link
                            key={c.id}
                            href={`/contacts/${c.id}`}
                            onClick={() => setAssistantOpen(false)}
                            className="text-xs text-brand underline"
                          >
                            {c.name}
                          </Link>
                        ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
          {error && (
            <p role="alert" className="rounded-lg bg-late-soft px-3 py-2 text-sm text-late">
              {error.message}{" "}
              <button className="ml-2 underline" onClick={() => void send(error.question, input === error.question)}>
                Retry
              </button>
            </p>
          )}
          <div ref={endRef} />
        </div>

        <form
          className="border-t p-3"
          onSubmit={(e) => {
            e.preventDefault();
            void send(input);
          }}
        >
          <div className="flex items-end gap-2 rounded-xl border bg-background p-2 focus-within:border-brand">
            <label htmlFor="assistant-input" className="sr-only">
              Ask about your clients
            </label>
            <Textarea
              id="assistant-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void send(input);
                }
              }}
              placeholder="Ask about your clients…"
              rows={1}
              disabled={!enabled}
              className="max-h-40 min-h-9 resize-none border-0 p-1.5 shadow-none focus-visible:ring-0"
            />
            {streaming ? (
              <Button
                type="button"
                size="icon"
                variant="secondary"
                aria-label="Stop"
                onClick={() => abortRef.current?.abort()}
              >
                <SquareIcon />
              </Button>
            ) : (
              <Button type="submit" size="icon" variant="brand" aria-label="Send" disabled={!enabled || !input.trim()}>
                <ArrowUpIcon />
              </Button>
            )}
          </div>
          {turns.length > 0 && !streaming && (
            <button
              type="button"
              onClick={() => setTurns([])}
              className="mt-2 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
            >
              <Trash2Icon className="size-3" /> New conversation
            </button>
          )}
        </form>
      </SheetContent>
    </Sheet>
  );
}
