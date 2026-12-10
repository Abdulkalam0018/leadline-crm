"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { AlarmClockIcon, MailIcon, MoreHorizontalIcon } from "lucide-react";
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
        "shrink-0 rounded-md px-2 py-0.5 text-xs font-bold whitespace-nowrap",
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
    return <p className="px-5 py-8 text-center text-sm text-muted-foreground">{emptyText}</p>;
  }

  return (
    <ul className="divide-y">
      {visible.map((f) => (
        <li key={f.id} className="group flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/40 sm:px-5">
          <Checkbox
            className="size-[18px]"
            aria-label={`Mark “${f.title}” as done`}
            onCheckedChange={(v) => v && complete(f)}
          />
          <ContactAvatar name={f.contactName} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{f.title}</p>
            <p className="truncate text-xs text-muted-foreground">
              <Link href={`/contacts/${f.contactId}`} className="hover:text-foreground hover:underline">
                {f.contactName}
              </Link>
              {f.company ? ` · ${f.company}` : ""}
              {f.dealLabel ? ` · ${f.dealLabel}` : ""}
            </p>
          </div>
          {showAi && (
            <Button
              variant="ghost"
              size="sm"
              className="hidden text-brand opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 sm:inline-flex"
              onClick={() =>
                askAssistant(`Write a short follow-up email to ${f.contactName} so I can "${f.title}". Use what my notes say about them.`)
              }
            >
              <MailIcon /> Draft email
            </Button>
          )}
          <DueChip dueOn={f.dueOn} today={today} />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label={`More for ${f.title}`}>
                <MoreHorizontalIcon />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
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
