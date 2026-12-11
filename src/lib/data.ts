import "server-only";
import { cache } from "react";
import { and, asc, count, desc, eq, inArray, isNotNull, isNull, lte, sql, type AnyColumn, type SQL } from "drizzle-orm";
import { db, schema } from "@/db";
import type { CurrentUser } from "./auth";
import type { ContactContext } from "./ai-prompts";
import { formatMoney } from "./money";
import { STAGE_INFO } from "./pipeline";
import { formatTimestamp, todayIn } from "./dates";

const { contacts, deals, notes, followUps } = schema;

export async function listContacts(userId: string, query = "") {
  const [rows, userDeals, open] = await Promise.all([
    db.select().from(contacts).where(eq(contacts.userId, userId)).orderBy(asc(contacts.name)),
    db.select({ contactId: deals.contactId, stage: deals.stage, valueMinor: deals.valueMinor }).from(deals).where(eq(deals.userId, userId)),
    db
      .select({ contactId: followUps.contactId, title: followUps.title, dueOn: followUps.dueOn })
      .from(followUps)
      .where(and(eq(followUps.userId, userId), isNull(followUps.doneAt)))
      .orderBy(asc(followUps.dueOn)),
  ]);

  const q = query.trim().toLowerCase();
  const filtered = q
    ? rows.filter((c) =>
        [c.name, c.email, c.company, c.role].some((f) => f?.toLowerCase().includes(q)),
      )
    : rows;

  const dealTotals = new Map<string, { count: number; value: number }>();
  for (const deal of userDeals) {
    if (!STAGE_INFO[deal.stage].open) continue;
    const total = dealTotals.get(deal.contactId) ?? { count: 0, value: 0 };
    total.count++; total.value += deal.valueMinor;
    dealTotals.set(deal.contactId, total);
  }
  const nextFollowUps = new Map<string, (typeof open)[number]>();
  for (const followUp of open) if (!nextFollowUps.has(followUp.contactId)) nextFollowUps.set(followUp.contactId, followUp);

  return filtered.map((c) => {
    const total = dealTotals.get(c.id);
    return {
      ...c,
      openDealCount: total?.count ?? 0,
      openValueMinor: total?.value ?? 0,
      nextFollowUp: nextFollowUps.get(c.id) ?? null,
    };
  });
}

export async function getContact(userId: string, contactId: string) {
  const contact = await db.query.contacts.findFirst({
    where: and(eq(contacts.id, contactId), eq(contacts.userId, userId)),
  });
  if (!contact) return null;
  const [contactDeals, contactNotes, contactFollowUps] = await Promise.all([
    db
      .select()
      .from(deals)
      .where(and(eq(deals.contactId, contactId), eq(deals.userId, userId)))
      .orderBy(desc(deals.createdAt)),
    db
      .select()
      .from(notes)
      .where(and(eq(notes.contactId, contactId), eq(notes.userId, userId)))
      .orderBy(desc(notes.createdAt)),
    db
      .select()
      .from(followUps)
      .where(and(eq(followUps.contactId, contactId), eq(followUps.userId, userId)))
      .orderBy(asc(followUps.dueOn)),
  ]);
  return { contact, deals: contactDeals, notes: contactNotes, followUps: contactFollowUps };
}

export const listDealsWithContacts = cache(async (userId: string) => {
  return db
    .select({
      id: deals.id,
      title: deals.title,
      valueMinor: deals.valueMinor,
      stage: deals.stage,
      stageChangedAt: deals.stageChangedAt,
      createdAt: deals.createdAt,
      contactId: deals.contactId,
      contactName: contacts.name,
      company: contacts.company,
    })
    .from(deals)
    .innerJoin(contacts, eq(contacts.id, deals.contactId))
    .where(eq(deals.userId, userId))
    .orderBy(desc(deals.valueMinor));
});

export const listOpenFollowUps = cache(async (userId: string) => {
  return db
    .select({
      id: followUps.id,
      title: followUps.title,
      dueOn: followUps.dueOn,
      contactId: followUps.contactId,
      contactName: contacts.name,
      company: contacts.company,
    })
    .from(followUps)
    .innerJoin(contacts, eq(contacts.id, followUps.contactId))
    .where(and(eq(followUps.userId, userId), isNull(followUps.doneAt)))
    .orderBy(asc(followUps.dueOn), asc(followUps.createdAt));
});

export async function listRecentNotes(userId: string, limit = 5) {
  return db
    .select({
      id: notes.id,
      body: notes.body,
      createdAt: notes.createdAt,
      contactId: notes.contactId,
      contactName: contacts.name,
    })
    .from(notes)
    .innerJoin(contacts, eq(contacts.id, notes.contactId))
    .where(eq(notes.userId, userId))
    .orderBy(desc(notes.createdAt))
    .limit(limit);
}

export async function contactContext(
  user: CurrentUser,
  contactId: string,
): Promise<ContactContext | null> {
  const data = await getContact(user.id, contactId);
  if (!data) return null;
  return {
    todayIso: todayIn(user.timeZone),
    senderName: user.name,
    currency: user.currency,
    contact: {
      name: data.contact.name,
      email: data.contact.email,
      company: data.contact.company,
      role: data.contact.role,
    },
    deals: data.deals.map((d) => ({
      title: d.title,
      stage: STAGE_INFO[d.stage].label,
      value: formatMoney(d.valueMinor, user.currency),
    })),
    notes: data.notes.map((n) => ({
      when: formatTimestamp(n.createdAt, user.timeZone),
      body: n.body,
    })),
    followUps: data.followUps.map((f) => ({
      title: f.title,
      dueOn: f.dueOn,
      done: f.doneAt !== null,
    })),
  };
}

export async function countContacts(userId: string): Promise<number> {
  const [row] = await db.select({ n: count() }).from(contacts).where(eq(contacts.userId, userId));
  return row?.n ?? 0;
}

export async function listActivitySources(userId: string) {
  const since = new Date(Date.now() - 1000 * 60 * 60 * 24 * 60);
  const [cs, ns, ds, done] = await Promise.all([
    db.select({ id: contacts.id, name: contacts.name, createdAt: contacts.createdAt }).from(contacts)
      .where(eq(contacts.userId, userId)).orderBy(desc(contacts.createdAt)).limit(20),
    listRecentNotes(userId, 20),
    db.select({ id: deals.id, contactId: deals.contactId, title: deals.title, stage: deals.stage, createdAt: deals.createdAt, stageChangedAt: deals.stageChangedAt })
      .from(deals).where(eq(deals.userId, userId)).orderBy(desc(deals.stageChangedAt)).limit(20),
    db.select({ id: followUps.id, contactId: followUps.contactId, contactName: contacts.name, title: followUps.title, doneAt: followUps.doneAt })
      .from(followUps).innerJoin(contacts, eq(contacts.id, followUps.contactId))
      .where(and(eq(followUps.userId, userId), isNotNull(followUps.doneAt))).orderBy(desc(followUps.doneAt)).limit(20),
  ]);
  return {
    contacts: cs.filter((c) => c.createdAt > since),
    notes: ns.map((n) => ({ ...n })),
    deals: ds,
    done: done.filter((f): f is typeof f & { doneAt: Date } => f.doneAt !== null),
  };
}

/** Light list for the ⌘K palette. */
export const listContactIndex = cache(async (userId: string) => {
  return db
    .select({ id: contacts.id, name: contacts.name, company: contacts.company })
    .from(contacts)
    .where(eq(contacts.userId, userId))
    .orderBy(asc(contacts.name));
});

const SNAPSHOT_MAX_CHARS = 60_000;
const SNAPSHOT_CONTACTS = 150;
const PER_CLIENT = { deals: 25, followUps: 25, notes: 6 };

/** Row number within each contact, for "the first N per contact" queries (SQLite window function). */
function rankWithinContact(contactCol: AnyColumn, order: SQL) {
  return sql<number>`row_number() over (partition by ${contactCol} order by ${order})`.as("rn");
}

/**
 * A plain-text picture of the user's CRM for the assistant, bounded so the prompt stays small:
 * the 150 most recently edited or noted contacts, each with up to 25 deals (latest first), 25 open
 * follow-ups (soonest first) and 6 latest notes, cut between clients at 60,000 characters.
 */
export async function crmSnapshot(user: CurrentUser): Promise<string> {
  const today = todayIn(user.timeZone);
  const cs = await db
    .select()
    .from(contacts)
    .where(eq(contacts.userId, user.id))
    .orderBy(desc(contacts.updatedAt))
    .limit(SNAPSHOT_CONTACTS);
  const ids = cs.map((c) => c.id);
  if (ids.length === 0) return "";

  const rankedDeals = db
    .select({
      contactId: deals.contactId,
      title: deals.title,
      stage: deals.stage,
      valueMinor: deals.valueMinor,
      stageChangedAt: deals.stageChangedAt,
      rn: rankWithinContact(deals.contactId, sql`${deals.stageChangedAt} desc`),
    })
    .from(deals)
    .where(and(eq(deals.userId, user.id), inArray(deals.contactId, ids)))
    .as("ranked_deals");
  const rankedFollowUps = db
    .select({
      contactId: followUps.contactId,
      title: followUps.title,
      dueOn: followUps.dueOn,
      rn: rankWithinContact(followUps.contactId, sql`${followUps.dueOn} asc`),
    })
    .from(followUps)
    .where(and(eq(followUps.userId, user.id), isNull(followUps.doneAt), inArray(followUps.contactId, ids)))
    .as("ranked_follow_ups");
  const rankedNotes = db
    .select({
      contactId: notes.contactId,
      body: notes.body,
      createdAt: notes.createdAt,
      rn: rankWithinContact(notes.contactId, sql`${notes.createdAt} desc`),
    })
    .from(notes)
    .where(and(eq(notes.userId, user.id), inArray(notes.contactId, ids)))
    .as("ranked_notes");

  const [ds, fs, ns] = await Promise.all([
    db.select().from(rankedDeals).where(lte(rankedDeals.rn, PER_CLIENT.deals)).orderBy(asc(rankedDeals.rn)),
    db.select().from(rankedFollowUps).where(lte(rankedFollowUps.rn, PER_CLIENT.followUps)).orderBy(asc(rankedFollowUps.rn)),
    db.select().from(rankedNotes).where(lte(rankedNotes.rn, PER_CLIENT.notes)).orderBy(asc(rankedNotes.rn)),
  ]);

  const esc = (s: string) => s.replace(/</g, "‹").replace(/>/g, "›").replace(/"/g, "”");
  const lines: string[] = [];
  for (const c of cs) {
    lines.push(`<client name="${esc(c.name)}"${c.company ? ` company="${esc(c.company)}"` : ""}${c.role ? ` role="${esc(c.role)}"` : ""}>`);
    for (const d of ds.filter((x) => x.contactId === c.id)) {
      lines.push(`  deal: ${esc(d.title)}, ${STAGE_INFO[d.stage].label}, ${formatMoney(d.valueMinor, user.currency)}, stage since ${todayIn(user.timeZone, new Date(d.stageChangedAt))}`);
    }
    for (const f of fs.filter((x) => x.contactId === c.id)) {
      const state = f.dueOn < today ? "OVERDUE" : f.dueOn === today ? "due today" : "upcoming";
      lines.push(`  follow-up (${state}): ${esc(f.title)}, due ${f.dueOn}`);
    }
    for (const n of ns.filter((x) => x.contactId === c.id)) {
      lines.push(`  note ${todayIn(user.timeZone, new Date(n.createdAt))}: ${esc(n.body.slice(0, 400))}`);
    }
    lines.push(`</client>`);
  }
  return capSnapshot(lines.join("\n"));
}

/** Cuts between clients when possible, otherwise at a line break, so the model never gets nothing. */
export function capSnapshot(text: string, max = SNAPSHOT_MAX_CHARS): string {
  if (text.length <= max) return text;
  const clientEnd = text.lastIndexOf("</client>", max - "</client>".length);
  if (clientEnd > 0) return `${text.slice(0, clientEnd + "</client>".length)}\n(more clients not shown)`;
  const lineEnd = text.lastIndexOf("\n", max);
  return `${text.slice(0, lineEnd > 0 ? lineEnd : max)}\n(the rest is not shown)`;
}
