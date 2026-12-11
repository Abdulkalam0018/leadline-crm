"use client";

import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import {
  BriefcaseIcon,
  CalendarClockIcon,
  FileTextIcon,
  Loader2Icon,
  RotateCcwIcon,
  SparklesIcon,
  UserIcon,
} from "lucide-react";
import { runCapture, saveCapture } from "@/app/actions/ai";
import type { Capture } from "@/lib/ai-prompts";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { Field, FormMessage, SubmitButton } from "@/components/form-bits";

const EXAMPLE = `Hi! Great to meet you at the meetup on Thursday.

As discussed, we'd love help rebuilding our booking page before the spring season. Budget is around 4,500. Could you send over a rough plan by next Friday?

Jonas Weber
Operations Lead, Alpine Trails GmbH
jonas.weber@alpinetrails.example | +49 89 1234 5678`;

function Section({ icon: Icon, title, children }: { icon: typeof UserIcon; title: string; children: React.ReactNode }) {
  return (
    <fieldset className="space-y-3">
      <legend className="mb-3 flex items-center gap-2 text-sm font-extrabold">
        <Icon className="size-4 text-muted-foreground" /> {title}
      </legend>
      {children}
    </fieldset>
  );
}

export function CaptureFlow({ enabled, currency }: { enabled: boolean; currency: string }) {
  const [text, setText] = useState("");
  const [result, setResult] = useState<Capture | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [saveState, saveAction] = useActionState(saveCapture, undefined);
  const e = saveState?.errors ?? {};
  const sv = saveState?.values;
  // After a failed save, show what the user typed rather than the AI's first guess.
  const pick = (key: string, fallback: string | null | undefined) => (sv ? (sv[key] ?? "") : (fallback ?? ""));

  if (!enabled) {
    return (
      <Card>
        <CardContent>
          <p className="font-semibold">AI features are off on this server.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Add <code className="rounded bg-muted px-1">ANTHROPIC_API_KEY</code> to the environment and restart to turn
            them on. You can also{" "}
            <Link href="/contacts/new" className="text-brand underline">
              add a contact manually
            </Link>
            .
          </p>
        </CardContent>
      </Card>
    );
  }

  function extract() {
    setError(null);
    startTransition(async () => {
      const res = await runCapture(text);
      if (res.ok) setResult(res.data);
      else setError(res.message);
    });
  }

  if (!result) {
    return (
      <div className="grid items-start gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardContent className="space-y-4">
            <div className="grid gap-1.5">
              <Label htmlFor="capture-text">Pasted text</Label>
              <Textarea
                id="capture-text"
                value={text}
                onChange={(ev) => setText(ev.target.value)}
                rows={11}
                className="min-h-56 bg-card leading-relaxed"
                placeholder="Paste an email, notes from a call, or someone's signature"
                disabled={pending}
              />
            </div>
            {pending && (
              <div className="space-y-2" role="status" aria-label="Reading the text">
                <p className="flex items-center gap-2 text-sm font-semibold text-brand">
                  <Loader2Icon className="size-4 animate-spin" /> Reading the text and filling in the details…
                </p>
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            )}
            <FormMessage error={error ?? undefined} />
            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" variant="brand" onClick={extract} disabled={pending || text.trim().length === 0}>
                <SparklesIcon /> {pending ? "Reading…" : "Fill in the details"}
              </Button>
              <Button type="button" variant="outline" onClick={() => setText(EXAMPLE)} disabled={pending}>
                Use an example email
              </Button>
            </div>
          </CardContent>
        </Card>
        <aside className="rounded-2xl bg-brand-soft p-6">
          <FileTextIcon className="mb-4 size-6 text-brand" />
          <h2 className="editorial text-2xl">Review before saving.</h2>
          <p className="mt-3 text-sm leading-relaxed">
            Leadline sends the pasted text to its AI provider to find contact details, deal terms and a next step. You
            choose what goes into your CRM.
          </p>
        </aside>
      </div>
    );
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1.6fr_1fr]">
      <Card>
        <CardContent>
          <form action={saveAction} className="space-y-7" noValidate>
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-extrabold">Check the details</h2>
                <p className="text-sm text-muted-foreground">
                  Change anything that&rsquo;s wrong. Clear a section to skip it.
                </p>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={() => setResult(null)}>
                <RotateCcwIcon /> Start over
              </Button>
            </div>
            <Section icon={UserIcon} title="Contact">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Name" name="name" required defaultValue={pick("name", result.name)} error={e.name} />
                <Field
                  label="Email"
                  name="email"
                  type="email"
                  defaultValue={pick("email", result.email)}
                  error={e.email}
                />
                <Field
                  label="Company"
                  name="company"
                  defaultValue={pick("company", result.company)}
                  error={e.company}
                />
                <Field label="Role" name="role" defaultValue={pick("role", result.role)} error={e.role} />
                <Field label="Phone" name="phone" defaultValue={pick("phone", result.phone)} error={e.phone} />
              </div>
            </Section>
            <Section icon={FileTextIcon} title="Note">
              <div className="grid gap-1.5">
                <Label htmlFor="capture-note">
                  Note <span className="font-normal text-muted-foreground">(optional)</span>
                </Label>
                <Textarea
                  id="capture-note"
                  name="note"
                  rows={3}
                  className="bg-card"
                  defaultValue={pick("note", result.note)}
                />
              </div>
            </Section>
            <Section icon={BriefcaseIcon} title="Deal">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="What's the work?" name="dealTitle" defaultValue={pick("dealTitle", result.deal?.title)} />
                <Field
                  label={`Value (${currency})`}
                  name="dealValue"
                  inputMode="decimal"
                  defaultValue={pick("dealValue", result.deal?.value != null ? String(result.deal.value) : "")}
                  error={e.dealValue}
                />
              </div>
            </Section>
            <Section icon={CalendarClockIcon} title="Next step">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label="Follow-up"
                  name="followUpTitle"
                  defaultValue={pick("followUpTitle", result.followUp?.title)}
                />
                <Field
                  label="Due on"
                  name="followUpDueOn"
                  type="date"
                  defaultValue={pick("followUpDueOn", result.followUp?.dueOn)}
                  error={e.followUpDueOn}
                />
              </div>
            </Section>
            <SubmitButton size="lg" pendingText="Saving…">
              Save contact
            </SubmitButton>{" "}
            <Button asChild variant="ghost">
              <Link href="/contacts">Cancel</Link>
            </Button>
          </form>
        </CardContent>
      </Card>
      <aside className="rounded-2xl border bg-secondary p-5">
        <h2 className="editorial text-xl">Original conversation</h2>
        <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-relaxed">{text}</p>
      </aside>
    </div>
  );
}
