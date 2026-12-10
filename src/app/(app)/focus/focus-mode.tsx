"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { AlarmClockIcon, CheckIcon, CopyIcon, MailIcon, PartyPopperIcon, RefreshCwIcon, SkipForwardIcon, SparklesIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { ContactAvatar } from "@/components/contact-avatar";
import { DueChip } from "@/components/follow-up-list";
import { runEmailDraft } from "@/app/actions/ai";
import { setFollowUpDone, snoozeFollowUp } from "@/app/actions/crm";

export type FocusItem = {
  id: string;
  title: string;
  dueOn: string;
  contactId: string;
  contactName: string;
  company: string | null;
  email: string | null;
  lastNote: string | null;
  why: string[];
};

type Outcome = "done" | "snoozed" | "skipped";

export function FocusMode({ items, today, upcoming, aiEnabled }: { items: FocusItem[]; today: string; upcoming: boolean; aiEnabled: boolean }) {
  // The queue is fixed when the page opens, so finishing items doesn't reshuffle it.
  const [queue] = useState(items);
  const [index, setIndex] = useState(0);
  const [outcomes, setOutcomes] = useState<Outcome[]>([]);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [drafting, setDrafting] = useState(false);
  const [draftError, setDraftError] = useState<string | null>(null);
  const [busy, startTransition] = useTransition();
  const item = queue[index];
  // The follow-up on screen right now. A draft that comes back for any other one is dropped,
  // so one client's email can never land under another client's name.
  const currentId = useRef<string | null>(null);
  // Declared before the draft effect below, so it always updates first.
  useEffect(() => {
    currentId.current = item?.id ?? null;
  }, [item]);

  const draft = useCallback(
    async (target: FocusItem) => {
      if (!aiEnabled) return;
      setDrafting(true);
      setDraftError(null);
      setSubject("");
      setBody("");
      const res = await runEmailDraft(target.contactId, target.title);
      if (currentId.current !== target.id) return;
      setDrafting(false);
      if (res.ok) {
        setSubject(res.data.subject);
        setBody(res.data.body);
      } else setDraftError(res.message);
    },
    [aiEnabled],
  );

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetches the draft for the item now on screen
    if (item) void draft(item);
  }, [item, draft]);

  function advance(outcome: Outcome) {
    setOutcomes((o) => [...o, outcome]);
    setIndex((i) => i + 1);
    setSubject("");
    setBody("");
    setDrafting(false);
  }

  function markDone(openMail: boolean) {
    if (!item) return;
    if (openMail && item.email) {
      window.location.href = `mailto:${item.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    }
    startTransition(async () => {
      const res = await setFollowUpDone(item.id, true);
      if (!res.ok) return void toast.error("Couldn't update that follow-up.");
      toast.success(`Done: ${item.title}`);
      advance("done");
    });
  }

  function snooze() {
    if (!item) return;
    startTransition(async () => {
      const res = await snoozeFollowUp(item.id, 2);
      if (!res.ok) return void toast.error("Couldn't snooze that follow-up.");
      toast(`Snoozed for 2 days: ${item.title}`);
      advance("snoozed");
    });
  }

  if (queue.length === 0) {
    return (
      <div className="mx-auto max-w-lg py-16 text-center">
        <PartyPopperIcon className="mx-auto size-10 text-brand" />
        <h1 className="mt-4 text-3xl font-extrabold">You&rsquo;re all caught up.</h1>
        <p className="mt-2 text-muted-foreground">Nothing is due in the next week. Add follow-ups from a client page to plan ahead.</p>
        <Button asChild className="mt-6">
          <Link href="/contacts">Open contacts</Link>
        </Button>
      </div>
    );
  }

  if (!item) {
    const done = outcomes.filter((o) => o === "done").length;
    const snoozed = outcomes.filter((o) => o === "snoozed").length;
    return (
      <div className="mx-auto max-w-lg py-16 text-center">
        <PartyPopperIcon className="mx-auto size-10 text-brand" />
        <h1 className="mt-4 text-3xl font-extrabold">Queue cleared.</h1>
        <p className="mt-2 text-muted-foreground">
          {done} done, {snoozed} snoozed, {outcomes.length - done - snoozed} skipped.
        </p>
        <Button asChild className="mt-6">
          <Link href="/today">Back to Today</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex items-center gap-3 text-sm text-muted-foreground">
        <span className="shrink-0 font-semibold tabular">
          {index + 1} of {queue.length}
        </span>
        <Progress value={Math.max(4, (index / queue.length) * 100)} className="h-1.5" aria-label="Progress through the queue" />
        {upcoming && <span className="shrink-0">Coming up this week</span>}
      </div>

      <div className="flex items-start gap-4">
        <ContactAvatar name={item.contactName} className="size-12 text-base" />
        <div className="min-w-0 flex-1">
          <p className="text-sm text-muted-foreground">
            <Link href={`/contacts/${item.contactId}`} className="hover:underline">
              {item.contactName}
            </Link>
            {item.company ? ` · ${item.company}` : ""}
          </p>
          <h1 className="text-2xl font-extrabold sm:text-3xl">{item.title}</h1>
        </div>
        <DueChip dueOn={item.dueOn} today={today} />
      </div>

      <Card className="gap-3 py-4">
        <CardContent className="space-y-3">
          <p className="flex items-center gap-1.5 text-sm font-bold">
            <SparklesIcon className="size-4 text-brand" /> Why now
          </p>
          <div className="flex flex-wrap gap-2">
            {item.why.map((w) => (
              <span key={w} className="rounded-lg bg-muted px-2.5 py-1 text-sm">
                {w}
              </span>
            ))}
          </div>
          {item.lastNote && <p className="border-l-2 pl-3 text-sm text-muted-foreground">{item.lastNote}</p>}
        </CardContent>
      </Card>

      <Card className="gap-3 py-4">
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="flex items-center gap-1.5 text-sm font-bold">
              <MailIcon className="size-4" /> {aiEnabled ? "Email drafted by AI" : "Your email"}
            </p>
            {aiEnabled && (
              <Button variant="ghost" size="sm" onClick={() => void draft(item)} disabled={drafting}>
                <RefreshCwIcon className={drafting ? "animate-spin" : ""} /> Rewrite
              </Button>
            )}
          </div>
          {draftError && (
            <p role="alert" className="rounded-lg bg-late-soft px-3 py-2 text-sm text-late">
              {draftError}
            </p>
          )}
          {drafting ? (
            <div className="space-y-2" aria-label="Drafting the email">
              <Skeleton className="h-9 w-2/3" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-11/12" />
              <Skeleton className="h-4 w-4/5" />
              <Skeleton className="h-4 w-1/3" />
            </div>
          ) : (
            <div className="space-y-2">
              <div className="grid gap-1.5">
                <Label htmlFor="focus-subject">Subject</Label>
                <Input id="focus-subject" value={subject} onChange={(e) => setSubject(e.target.value)} className="bg-card" />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="focus-body">Message</Label>
                <Textarea id="focus-body" value={body} onChange={(e) => setBody(e.target.value)} rows={9} className="bg-card leading-relaxed" />
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center gap-2">
        {item.email && (
          <Button variant="brand" size="lg" onClick={() => markDone(true)} disabled={busy || drafting || !body}>
            <MailIcon /> Open in email &amp; mark done
          </Button>
        )}
        <Button variant={item.email ? "outline" : "default"} size="lg" onClick={() => markDone(false)} disabled={busy}>
          <CheckIcon /> Mark done
        </Button>
        {body && (
          <Button
            variant="outline"
            size="lg"
            onClick={() =>
              navigator.clipboard
                .writeText(`Subject: ${subject}\n\n${body}`)
                .then(() => toast("Email copied"))
                .catch(() => toast.error("Couldn't copy. Select the text and copy it yourself."))
            }
          >
            <CopyIcon /> Copy
          </Button>
        )}
        <Button variant="ghost" size="lg" onClick={snooze} disabled={busy}>
          <AlarmClockIcon /> Snooze 2 days
        </Button>
        <Button variant="ghost" size="lg" onClick={() => advance("skipped")} disabled={busy} className="ml-auto">
          Skip <SkipForwardIcon />
        </Button>
      </div>
    </div>
  );
}
