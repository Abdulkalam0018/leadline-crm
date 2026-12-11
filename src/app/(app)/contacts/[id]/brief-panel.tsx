"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { CalendarPlusIcon, Loader2Icon, RefreshCwIcon, SparklesIcon, TriangleAlertIcon } from "lucide-react";
import { runBrief } from "@/app/actions/ai";
import { addFollowUp } from "@/app/actions/crm";
import type { Brief } from "@/lib/ai-prompts";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Typewriter } from "@/components/typewriter";

function readableDate(iso: string): string {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

export function BriefPanel({ contactId, enabled }: { contactId: string; enabled: boolean }) {
  const [brief, setBrief] = useState<Brief | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [scheduled, setScheduled] = useState(false);
  const [pending, startTransition] = useTransition();
  const [scheduling, startScheduling] = useTransition();

  function generate() {
    setError(null);
    setScheduled(false);
    startTransition(async () => {
      const res = await runBrief(contactId);
      if (res.ok) setBrief(res.data);
      else setError(res.message);
    });
  }

  function schedule() {
    if (!brief?.followUp) return;
    const fd = new FormData();
    fd.set("contactId", contactId);
    fd.set("title", brief.followUp.title);
    fd.set("dueOn", brief.followUp.dueOn);
    startScheduling(async () => {
      const res = await addFollowUp(undefined, fd);
      if (res?.ok) {
        setScheduled(true);
        toast.success("Follow-up scheduled", {
          description: `${brief.followUp!.title}, ${readableDate(brief.followUp!.dueOn)}`,
        });
      } else setError(res?.message ?? Object.values(res?.errors ?? {})[0] ?? "Couldn't schedule that.");
    });
  }

  return (
    <section
      aria-labelledby="brief-h"
      className="relative overflow-hidden rounded-2xl bg-brand-soft border p-5 text-foreground"
    >
      <p className="eyebrow mb-3">Relationship briefing</p>
      <div className="relative flex flex-wrap items-center justify-between gap-3">
        <h2 id="brief-h" className="flex items-center gap-2 editorial text-2xl">
          <SparklesIcon className="size-5 text-brand" /> Where things stand
        </h2>
        {enabled && (
          <Button onClick={generate} disabled={pending} variant={brief ? "secondary" : "brand"} size="sm">
            {pending ? <Loader2Icon className="animate-spin" /> : brief ? <RefreshCwIcon /> : <SparklesIcon />}
            {pending ? "Reading the history…" : brief ? "Refresh brief" : "Brief me"}
          </Button>
        )}
      </div>

      <div className="relative">
        {!enabled && (
          <p className="mt-2 text-sm text-muted-foreground">
            Add ANTHROPIC_API_KEY to the server to get an AI brief on every contact.
          </p>
        )}
        {enabled && !brief && !error && !pending && (
          <p className="mt-2 max-w-prose text-sm text-muted-foreground">
            A short read on this relationship from its notes, deals and follow-ups, with the one next step that matters.
          </p>
        )}
        {pending && !brief && (
          <div className="mt-4 space-y-2">
            <Skeleton className="h-4 w-full bg-muted" />
            <Skeleton className="h-4 w-11/12 bg-muted" />
            <Skeleton className="h-4 w-2/3 bg-muted" />
          </div>
        )}
        {error && (
          <p role="alert" className="mt-3 rounded-lg bg-late-soft px-3 py-2 text-sm text-late">
            {error}
          </p>
        )}

        {brief && (
          <div className="mt-4 space-y-4" aria-live="polite">
            <p className="text-[15px] leading-relaxed">
              <Typewriter text={brief.summary} />
            </p>
            {brief.risks.length > 0 && (
              <div>
                <h3 className="mb-2 text-sm font-semibold">Potential risks</h3>
                <ul className="space-y-1.5">
                  {brief.risks.map((r) => (
                    <li key={r} className="flex gap-2 text-sm text-foreground">
                      <TriangleAlertIcon className="mt-0.5 size-4 shrink-0 text-due" />
                      {r}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="rounded-xl bg-card p-4 border">
              <p className="text-xs font-bold text-brand">Next step</p>
              <p className="mt-1 font-semibold">{brief.nextStep}</p>
              {brief.followUp && (
                <div className="mt-3">
                  {scheduled ? (
                    <p role="status" className="text-sm text-foreground">
                      Scheduled &ldquo;{brief.followUp.title}&rdquo; for {readableDate(brief.followUp.dueOn)}.
                    </p>
                  ) : (
                    <Button
                      onClick={schedule}
                      disabled={scheduling}
                      size="sm"
                      className="h-auto py-2 text-left whitespace-normal"
                    >
                      <CalendarPlusIcon />
                      Schedule &ldquo;{brief.followUp.title}&rdquo; for {readableDate(brief.followUp.dueOn)}
                    </Button>
                  )}
                </div>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Written by AI from your notes. Check it before acting on it.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
