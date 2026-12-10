import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { aiConfigured } from "@/lib/ai";
import { listDealsWithContacts, listOpenFollowUps, listRecentNotes } from "@/lib/data";
import { daysBetween, relativeDay, todayIn } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { STAGE_INFO } from "@/lib/pipeline";
import { db, schema } from "@/db";
import { eq } from "drizzle-orm";
import { FocusMode, type FocusItem } from "./focus-mode";

export const metadata: Metadata = { title: "Focus mode" };

export default async function FocusPage() {
  const user = await requireUser();
  const today = todayIn(user.timeZone);
  const [followUps, deals, notes, contacts] = await Promise.all([
    listOpenFollowUps(user.id),
    listDealsWithContacts(user.id),
    listRecentNotes(user.id, 200),
    db.select({ id: schema.contacts.id, email: schema.contacts.email }).from(schema.contacts).where(eq(schema.contacts.userId, user.id)),
  ]);

  // Today's work: everything due or overdue; if that's clear, the coming week.
  let queue = followUps.filter((f) => f.dueOn <= today);
  const upcoming = queue.length === 0;
  if (upcoming) queue = followUps.filter((f) => daysBetween(today, f.dueOn) <= 7);

  const items: FocusItem[] = queue.map((f) => {
    const why: string[] = [];
    why.push(f.dueOn < today ? `Overdue: was due ${relativeDay(f.dueOn, today)}` : f.dueOn === today ? "Due today" : `Due ${relativeDay(f.dueOn, today)}`);
    const deal = deals.find((d) => d.contactId === f.contactId && STAGE_INFO[d.stage].open);
    if (deal) {
      const days = daysBetween(todayIn(user.timeZone, deal.stageChangedAt), today);
      why.push(`${formatMoney(deal.valueMinor, user.currency)} ${deal.title}, in ${STAGE_INFO[deal.stage].label} for ${days} day${days === 1 ? "" : "s"}`);
    }
    const note = notes.find((n) => n.contactId === f.contactId);
    if (note) {
      const days = daysBetween(todayIn(user.timeZone, note.createdAt), today);
      why.push(days === 0 ? "Last note today" : `Last note ${days} day${days === 1 ? "" : "s"} ago`);
    }
    return {
      id: f.id,
      title: f.title,
      dueOn: f.dueOn,
      contactId: f.contactId,
      contactName: f.contactName,
      company: f.company,
      email: contacts.find((c) => c.id === f.contactId)?.email ?? null,
      lastNote: note?.body ?? null,
      why,
    };
  });

  return <FocusMode items={items} today={today} upcoming={upcoming} aiEnabled={aiConfigured()} />;
}
