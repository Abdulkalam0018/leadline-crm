"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { GripVerticalIcon } from "lucide-react";
import { STAGES, type Stage } from "@/db/schema";
import { STAGE_DOT, STAGE_INFO } from "@/lib/pipeline";
import { formatMoney } from "@/lib/money";
import { moveDeal } from "@/app/actions/crm";
import { DueChip } from "@/components/follow-up-list";
import { ContactAvatar } from "@/components/contact-avatar";
import { cn } from "@/lib/utils";

type BoardDeal = {
  id: string;
  title: string;
  valueMinor: number;
  stage: Stage;
  contactId: string;
  contactName: string;
  company: string | null;
  nextStep: { title: string; dueOn: string } | null;
};

export function PipelineBoard({
  initialDeals,
  currency,
  today,
}: {
  today: string;
  initialDeals: BoardDeal[];
  currency: string;
}) {
  const [deals, setDeals] = useState(initialDeals);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overStage, setOverStage] = useState<Stage | null>(null);
  const [, startTransition] = useTransition();

  // Take fresh server data after any revalidation.
  // eslint-disable-next-line react-hooks/set-state-in-effect -- syncing local optimistic copy with new server props
  useEffect(() => setDeals(initialDeals), [initialDeals]);

  // Undo buttons in toasts run later, so they must read the board as it is then, not as it was.
  const dealsRef = useRef(deals);
  useEffect(() => {
    dealsRef.current = deals;
  });

  function move(id: string, stage: Stage, quiet = false) {
    const before = dealsRef.current;
    const deal = before.find((d) => d.id === id);
    if (!deal || deal.stage === stage) return;
    const from = deal.stage;
    const next = before.map((d) => (d.id === id ? { ...d, stage } : d));
    dealsRef.current = next;
    setDeals(next);
    startTransition(async () => {
      const res = await moveDeal(id, stage).catch(() => ({
        ok: false,
        message: "Couldn’t save the stage. Try again.",
      }));
      if (!res.ok) {
        // Put back only this deal, so other moves still in flight aren't undone with it.
        const restored = dealsRef.current.map((d) => (d.id === id ? { ...d, stage: from } : d));
        dealsRef.current = restored;
        setDeals(restored);
        toast.error(res.message ?? "Couldn't move that deal.");
        return;
      }
      if (quiet) return;
      const msg =
        stage === "won"
          ? `Won: ${deal.title}`
          : stage === "lost"
            ? `Marked lost: ${deal.title}`
            : `Moved to ${STAGE_INFO[stage].label}`;
      toast.success(msg, {
        description: stage === "won" ? formatMoney(deal.valueMinor, currency) : deal.title,
        action: { label: "Undo", onClick: () => move(id, from, true) },
      });
    });
  }

  return (
    <div className="-mx-4 overflow-x-auto px-4 pb-4 sm:mx-0 sm:px-0">
      <div className="grid min-w-[1080px] grid-cols-5 gap-3">
        {STAGES.map((stage) => {
          const inStage = deals.filter((d) => d.stage === stage);
          const total = inStage.reduce((s, d) => s + d.valueMinor, 0);
          const isOver = overStage === stage && dragId !== null;
          return (
            <section
              key={stage}
              aria-label={`${STAGE_INFO[stage].label} column`}
              data-stage={stage}
              onDragOver={(e) => {
                e.preventDefault();
                setOverStage(stage);
              }}
              onDragLeave={() => setOverStage((s) => (s === stage ? null : s))}
              onDrop={(e) => {
                e.preventDefault();
                const id = e.dataTransfer.getData("text/plain") || dragId;
                if (id) move(id, stage);
                setDragId(null);
                setOverStage(null);
              }}
              className={cn(
                "flex min-h-[28rem] flex-col rounded-xl border bg-muted/40 p-2 transition-colors",
                isOver && "border-brand bg-brand-soft",
              )}
            >
              <header className="space-y-1 px-2 pt-2 pb-4">
                <h2 className="flex items-center gap-2 text-sm font-extrabold">
                  <span aria-hidden="true" className={cn("size-2.5 rounded-full", STAGE_DOT[stage])} />
                  {STAGE_INFO[stage].label}
                  <span className="rounded-full bg-background px-1.5 text-xs font-semibold text-muted-foreground tabular">
                    {inStage.length}
                  </span>
                </h2>
                <span className="editorial block text-2xl tabular">{formatMoney(total, currency)}</span>
              </header>
              <ul className="flex flex-1 flex-col gap-2">
                {inStage.map((d) => (
                  <li
                    key={d.id}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData("text/plain", d.id);
                      e.dataTransfer.effectAllowed = "move";
                      setDragId(d.id);
                    }}
                    onDragEnd={() => {
                      setDragId(null);
                      setOverStage(null);
                    }}
                    className={cn(
                      "group cursor-grab rounded-lg border bg-card p-3 shadow-xs transition-all hover:-translate-y-px hover:shadow-md active:cursor-grabbing",
                      dragId === d.id && "shadow-lg opacity-60",
                    )}
                    data-testid="deal-card"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm leading-snug font-bold">{d.title}</p>
                      <GripVerticalIcon
                        className="size-4 shrink-0 text-muted-foreground/50 opacity-0 group-hover:opacity-100"
                        aria-hidden="true"
                      />
                    </div>
                    <Link
                      href={`/contacts/${d.contactId}`}
                      className="mt-2 flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground"
                    >
                      <ContactAvatar name={d.contactName} className="size-5 text-[9px]" />
                      <span className="truncate">{d.contactName}</span>
                    </Link>
                    {d.nextStep && STAGE_INFO[d.stage].open && (
                      <div className="mt-3 space-y-1 border-t pt-2">
                        <p className="text-xs text-muted-foreground">Contact follow-up</p>
                        <p className="text-xs">{d.nextStep.title}</p>
                        <DueChip dueOn={d.nextStep.dueOn} today={today} />
                      </div>
                    )}
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <span className="text-base font-extrabold tabular">{formatMoney(d.valueMinor, currency)}</span>
                      <select
                        aria-label={`Stage for ${d.title}`}
                        value={d.stage}
                        onChange={(e) => move(d.id, e.target.value as Stage)}
                        className="h-7 rounded-md border bg-background px-1.5 text-xs font-medium"
                      >
                        {STAGES.map((s) => (
                          <option key={s} value={s}>
                            {STAGE_INFO[s].label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </li>
                ))}
                {inStage.length === 0 && (
                  <li className="rounded-lg border border-dashed p-4 text-center text-xs text-muted-foreground">
                    {STAGE_INFO[stage].hint}
                  </li>
                )}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
