"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { AlarmClockIcon, LeafIcon, MailIcon, MoreHorizontalIcon } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ContactAvatar } from "@/components/contact-avatar";
import { useAppState } from "@/components/app-state";
import { setFollowUpDone, snoozeFollowUp } from "@/app/actions/crm";
import { relativeDay } from "@/lib/dates";
import { cn } from "@/lib/utils";

export type FollowUpRow = {
  id: string;
  title: string;
  dueOn: string;
  contactId: string;
  contactName: string;
  company: string | null;
  dealLabel?: string | null;
};

export function DueChip({ dueOn, today }: { dueOn: string; today: string }) {
  const tone = dueOn < today ? "late" : dueOn === today ? "due" : "later";
  return (
    <span
      className={cn(
        "shrink-0 rounded-full px-2 py-1 text-xs font-medium whitespace-nowrap",
        tone === "late" && "bg-late-soft text-late",
        tone === "due" && "bg-due-soft text-due",
        tone === "later" && "bg-muted text-muted-foreground",
      )}
    >
      {tone === "late" ? `${relativeDay(dueOn, today).replace(" ago", "")} late` : relativeDay(dueOn, today)}
    </span>
  );
}

/**
 * Follow-ups with one-click done (and Undo), snooze, and an AI email draft. Rows leave the list
 * straight away; the server catches up behind them.
 */
export function FollowUpList({
  items,
  today,
  emptyText,
  showAi = true,
}: {
  items: FollowUpRow[];
  today: string;
  emptyText: string;
  showAi?: boolean;
}) {
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const [, startTransition] = useTransition();
  const { askAssistant } = useAppState();
  const visible = useMemo(() => items.filter((i) => !hidden.has(i.id)), [items, hidden]);

  function hide(id: string, on: boolean) {
    setHidden((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function complete(item: FollowUpRow) {
    hide(item.id, true);
    startTransition(async () => {
      const res = await setFollowUpDone(item.id, true);
      if (!res.ok) {
        hide(item.id, false);
        toast.error("Couldn't update that follow-up.");
        return;
      }
      toast.success("Follow-up done", {
        description: item.title,
        action: {
          label: "Undo",
          onClick: () =>
            startTransition(async () => {
              const undone = await setFollowUpDone(item.id, false);
              if (undone.ok) hide(item.id, false);
              else toast.error("Couldn't undo that. Open the client to reopen the follow-up.");
            }),
        },
      });
    });
  }

  function snooze(item: FollowUpRow, days: number) {
    hide(item.id, true);
    startTransition(async () => {
      const res = await snoozeFollowUp(item.id, days);
      if (!res.ok) {
        hide(item.id, false);
        toast.error("Couldn't snooze that follow-up.");
        return;
      }
      toast(`Snoozed until ${relativeDay(res.dueOn!, today)}`, { description: item.title });
      hide(item.id, false);
    });
  }

  if (visible.length === 0) {
    return (
      <div className="px-5 py-8 text-center">
        <LeafIcon className="mx-auto mb-3 size-6 text-brand" />
        <p className="editorial text-xl">{emptyText}</p>
        {emptyText === "You’re all caught up." && (
          <>
            <p className="mt-2 text-sm text-muted-foreground">Good relationships are built one follow-up at a time.</p>
            <Link className="mt-3 inline-block text-sm text-brand underline" href="/contacts">
              Open contacts
            </Link>
          </>
        )}
      </div>
    );
  }

  return (
    <ul className="divide-y">
      {visible.map((f) => (
        <li
          key={f.id}
          className="group flex items-center gap-2.5 px-4 py-4 transition-colors hover:bg-muted/40 sm:px-5"
        >
          <Checkbox
            className="size-[18px]"
            aria-label={`Mark “${f.title}” as done`}
            onCheckedChange={(v) => v && complete(f)}
          />
          <ContactAvatar name={f.contactName} />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">
              <Link href={`/contacts/${f.contactId}`} className="hover:text-foreground hover:underline">
                {f.contactName}
              </Link>
            </p>
            <p className="text-xs text-muted-foreground">{f.company}</p>
            <p className="mt-1 text-sm">{f.title}</p>
            <p className="text-xs text-muted-foreground">{f.dealLabel}</p>
          </div>
          <DueChip dueOn={f.dueOn} today={today} />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label={`More for ${f.title}`}>
                <MoreHorizontalIcon />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {showAi && (
                <DropdownMenuItem
                  onSelect={() =>
                    askAssistant(
                      `Write a short follow-up email to ${f.contactName} about "${f.title}". Use the notes on their record.`,
                    )
                  }
                >
                  <MailIcon /> Draft email
                </DropdownMenuItem>
              )}
              <DropdownMenuItem asChild>
                <Link href={`/contacts/${f.contactId}`}>Open contact</Link>
              </DropdownMenuItem>
              <DropdownMenuLabel className="flex items-center gap-1.5">
                <AlarmClockIcon className="size-3.5" /> Snooze
              </DropdownMenuLabel>
              <DropdownMenuItem onSelect={() => snooze(f, 1)}>Until tomorrow</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => snooze(f, 3)}>3 days</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => snooze(f, 7)}>1 week</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </li>
      ))}
    </ul>
  );
}
