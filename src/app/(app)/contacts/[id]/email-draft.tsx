"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { CopyIcon, Loader2Icon, MailIcon, SparklesIcon } from "lucide-react";
import { runEmailDraft } from "@/app/actions/ai";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";

const PRESETS = ["Chase the proposal", "Thank them after our call", "Check in, it's been a while", "Ask for a referral"];

export function EmailDraft({ contactId, email, enabled }: { contactId: string; email: string | null; enabled: boolean }) {
  const [intent, setIntent] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (!enabled) return null;

  function draft(goal: string) {
    setIntent(goal);
    setError(null);
    startTransition(async () => {
      const res = await runEmailDraft(contactId, goal);
      if (res.ok) {
        setSubject(res.data.subject);
        setBody(res.data.body);
      } else setError(res.message);
    });
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(`Subject: ${subject}\n\n${body}`);
      toast("Email copied");
    } catch {
      setError("Couldn't copy. Select the text and copy it yourself.");
    }
  }

  const mailto = email ? `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}` : null;

  return (
    <Card className="gap-4">
      <CardHeader>
        <CardTitle id="email-h" className="flex items-center gap-2 text-sm font-extrabold">
          <SparklesIcon className="size-4 text-brand" /> Draft an email
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => draft(p)}
              disabled={pending}
              className="rounded-full border px-3 py-1 text-xs font-medium transition-colors hover:border-brand hover:text-brand disabled:opacity-50"
            >
              {p}
            </button>
          ))}
        </div>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            draft(intent);
          }}
        >
          <label htmlFor="email-intent" className="sr-only">
            What should the email do?
          </label>
          <Input id="email-intent" value={intent} onChange={(e) => setIntent(e.target.value)} className="h-9 bg-card" placeholder="Or say what it should do" />
          <Button type="submit" variant="brand" className="h-9" disabled={pending || intent.trim().length < 3}>
            {pending ? <Loader2Icon className="animate-spin" /> : null}
            {pending ? "Writing…" : "Draft"}
          </Button>
        </form>
        {error && (
          <p role="alert" className="rounded-lg bg-late-soft px-3 py-2 text-sm text-late">
            {error}
          </p>
        )}
        {pending && (
          <div className="space-y-2 pt-1">
            <Skeleton className="h-9 w-2/3" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
          </div>
        )}
        {body && !pending && (
          <div className="space-y-2" aria-live="polite">
            <div className="grid gap-1.5">
              <Label htmlFor="email-subject">Subject</Label>
              <Input id="email-subject" value={subject} onChange={(e) => setSubject(e.target.value)} className="h-9 bg-card" />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="email-body">Message</Label>
              <Textarea id="email-body" value={body} onChange={(e) => setBody(e.target.value)} rows={9} className="bg-card leading-relaxed" />
            </div>
            <div className="flex flex-wrap gap-2">
              {mailto && (
                <Button asChild>
                  <a href={mailto}>
                    <MailIcon /> Open in email app
                  </a>
                </Button>
              )}
              <Button type="button" variant="outline" onClick={copy}>
                <CopyIcon /> Copy
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
