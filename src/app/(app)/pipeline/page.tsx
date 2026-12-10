import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { listContacts, listDealsWithContacts } from "@/lib/data";
import { formatMoney } from "@/lib/money";
import { summarize } from "@/lib/pipeline";
import { todayIn } from "@/lib/dates";
import { PipelineBoard } from "./pipeline-board";
import { NewDealDialog } from "@/components/deal-form";

export const metadata: Metadata = { title: "Pipeline" };

export default async function PipelinePage() {
  const user = await requireUser();
  const [deals, contacts] = await Promise.all([listDealsWithContacts(user.id), listContacts(user.id)]);
  const today = todayIn(user.timeZone);
  const s = summarize(deals, today.slice(0, 7), (d) => todayIn(user.timeZone, d).slice(0, 7));

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold">Pipeline</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {formatMoney(s.openValueMinor, user.currency)} open across {s.openCount} deal{s.openCount === 1 ? "" : "s"}. Drag a card to move it.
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
      <PipelineBoard
        currency={user.currency}
        initialDeals={deals.map((d) => ({
          id: d.id,
          title: d.title,
          valueMinor: d.valueMinor,
          stage: d.stage,
          contactId: d.contactId,
          contactName: d.contactName,
          company: d.company,
        }))}
      />
    </div>
  );
}
