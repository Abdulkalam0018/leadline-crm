import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { listContactIndex, listDealsWithContacts, listOpenFollowUps } from "@/lib/data";
import { formatMoney } from "@/lib/money";
import { summarize } from "@/lib/pipeline";
import { todayIn } from "@/lib/dates";
import { PipelineBoard } from "./pipeline-board";
import { NewDealDialog } from "@/components/deal-form";

export const metadata: Metadata = { title: "Pipeline" };

export default async function PipelinePage() {
  const user = await requireUser();
  const [deals, contacts, followUps] = await Promise.all([listDealsWithContacts(user.id), listContactIndex(user.id), listOpenFollowUps(user.id)]);
  const today = todayIn(user.timeZone);
  const s = summarize(deals, today.slice(0, 7), (d) => todayIn(user.timeZone, d).slice(0, 7));

  const nextSteps = new Map<string, { title: string; dueOn: string }>();
  for (const followUp of followUps) {
    if (!nextSteps.has(followUp.contactId)) nextSteps.set(followUp.contactId, { title: followUp.title, dueOn: followUp.dueOn });
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold">Your opportunities.</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {formatMoney(s.openValueMinor, user.currency)} open across {s.openCount} deal{s.openCount === 1 ? "" : "s"}.
            Move a deal by dragging it or choosing its stage.
          </p>
        </div>
        {contacts.length > 0 ? (
          <NewDealDialog contacts={contacts.map((c) => ({ id: c.id, name: c.name }))} />
        ) : (
          <p className="text-sm text-muted-foreground">
            <Link href="/contacts/new" className="font-semibold text-brand hover:underline">
              Add a contact
            </Link>{" "}
            first; every deal belongs to someone.
          </p>
        )}
      </header>
      <div className="flex flex-wrap gap-x-8 gap-y-3 border-y py-4 text-sm">
        <span>
          Open value <strong className="ml-2 tabular">{formatMoney(s.openValueMinor, user.currency)}</strong>
        </span>
        <span>
          Won this month <strong className="ml-2 tabular">{formatMoney(s.wonThisMonthMinor, user.currency)}</strong>
        </span>
        <span>
          Total deals <strong className="ml-2 tabular">{deals.length}</strong>
        </span>
      </div>
      <PipelineBoard
        today={today}
        currency={user.currency}
        initialDeals={deals.map((d) => ({
          id: d.id,
          title: d.title,
          valueMinor: d.valueMinor,
          stage: d.stage,
          contactId: d.contactId,
          contactName: d.contactName,
          company: d.company,
          nextStep: nextSteps.get(d.contactId) ?? null,
        }))}
      />
    </div>
  );
}
