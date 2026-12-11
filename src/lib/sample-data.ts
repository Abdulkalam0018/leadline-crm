import "server-only";
import { db, schema } from "@/db";
import type { Stage } from "@/db/schema";
import { addDays } from "./dates";

type SampleContact = {
  name: string;
  email: string;
  company: string;
  role: string;
  phone?: string;
  deals: { title: string; value: number; stage: Stage; daysAgo: number }[];
  notes: { body: string; daysAgo: number }[];
  followUps: { title: string; inDays: number }[];
};

// Sample book of business for a freelance designer/developer.
const SAMPLE: SampleContact[] = [
  {
    name: "Priya Raman",
    email: "priya@northwindbakery.example",
    company: "Northwind Bakery",
    role: "Owner",
    phone: "+44 20 7946 0012",
    deals: [{ title: "Online ordering site", value: 6800, stage: "proposal", daysAgo: 4 }],
    notes: [
      {
        body: "Call went well. They lose about 30 phone orders a week at peak. Wants ordering live before the summer menu launch on 1 June. Budget around 7k, flexible if it includes delivery slots.",
        daysAgo: 9,
      },
      { body: "Sent proposal v2 with delivery slots as an add-on (+900).", daysAgo: 4 },
    ],
    followUps: [{ title: "Ask Priya if proposal v2 works", inDays: 0 }],
  },
  {
    name: "Marcus Lindqvist",
    email: "marcus@fjordlabs.example",
    company: "Fjord Labs",
    role: "Head of Product",
    deals: [
      { title: "Design system audit", value: 4200, stage: "won", daysAgo: 6 },
      { title: "Onboarding flow redesign", value: 9500, stage: "qualified", daysAgo: 2 },
    ],
    notes: [
      { body: "Audit signed. Kick-off next Monday, weekly check-ins on Thursdays.", daysAgo: 6 },
      {
        body: "Mentioned their onboarding drop-off is 60% at step 3. Wants a separate quote once the audit is under way.",
        daysAgo: 2,
      },
    ],
    followUps: [{ title: "Send onboarding redesign quote", inDays: 2 }],
  },
  {
    name: "Aisha Bello",
    email: "aisha@greenlinetransit.example",
    company: "Greenline Transit",
    role: "Marketing Manager",
    deals: [{ title: "Campaign landing pages", value: 3200, stage: "lead", daysAgo: 12 }],
    notes: [
      {
        body: "Met at the Lisbon product meetup. Their agency contract ends in March and they're unhappy with turnaround times.",
        daysAgo: 12,
      },
    ],
    followUps: [{ title: "Share two landing page case studies", inDays: -3 }],
  },
  {
    name: "Tom Okafor",
    email: "tom@okaforlegal.example",
    company: "Okafor Legal",
    role: "Partner",
    deals: [{ title: "Client portal", value: 12000, stage: "lost", daysAgo: 20 }],
    notes: [
      {
        body: "Went with an in-house build. Open to a maintenance retainer later in the year.",
        daysAgo: 20,
      },
    ],
    followUps: [{ title: "Check in about a maintenance retainer", inDays: 45 }],
  },
  {
    name: "Elena Petrova",
    email: "elena@studiopetrova.example",
    company: "Studio Petrova",
    role: "Founder",
    deals: [{ title: "Portfolio site refresh", value: 2400, stage: "lead", daysAgo: 1 }],
    notes: [{ body: "Referred by Marcus. Wants something simple she can edit herself.", daysAgo: 1 }],
    followUps: [{ title: "Book an intro call with Elena", inDays: 1 }],
  },
  {
    name: "Hannah Cole",
    email: "hannah@brightsidedental.example",
    company: "Brightside Dental",
    role: "Practice Manager",
    deals: [{ title: "Online booking widget", value: 2800, stage: "won", daysAgo: 20 }],
    notes: [{ body: "Booking widget live. Happy with it; mentioned a second clinic opening in spring.", daysAgo: 18 }],
    followUps: [{ title: "Ask Hannah about the second clinic", inDays: 30 }],
  },
  {
    name: "Diego Alvarez",
    email: "diego@casaverde.example",
    company: "Casa Verde",
    role: "Co-owner",
    deals: [
      { title: "Restaurant website", value: 3600, stage: "won", daysAgo: 45 },
      { title: "Menu photography refresh", value: 1800, stage: "won", daysAgo: 12 },
    ],
    notes: [{ body: "Paid on time both times. Great referral source; knows half the restaurants on his street.", daysAgo: 12 }],
    followUps: [],
  },
  {
    name: "Ravi Menon",
    email: "ravi@menonarchitects.example",
    company: "Menon Architects",
    role: "Director",
    deals: [{ title: "Brand refresh", value: 5200, stage: "won", daysAgo: 70 }],
    notes: [{ body: "Brand refresh delivered. Wants a portfolio site next year once the new projects are photographed.", daysAgo: 68 }],
    followUps: [{ title: "Check in about the portfolio site", inDays: 60 }],
  },
];

const DAY = 86_400_000;

export async function seedSampleData(userId: string, todayIso: string) {
  const now = Date.now();
  const contacts: (typeof schema.contacts.$inferInsert)[] = [];
  const deals: (typeof schema.deals.$inferInsert)[] = [];
  const notes: (typeof schema.notes.$inferInsert)[] = [];
  const followUps: (typeof schema.followUps.$inferInsert)[] = [];
  for (const s of SAMPLE) {
    const contactId = crypto.randomUUID();
    const oldest = Math.max(...s.notes.map((n) => n.daysAgo), ...s.deals.map((d) => d.daysAgo), 1);
    contacts.push({
      id: contactId,
      userId,
      name: s.name,
      email: s.email,
      company: s.company,
      role: s.role,
      phone: s.phone ?? null,
      createdAt: new Date(now - oldest * DAY),
      updatedAt: new Date(now - oldest * DAY),
    });
    if (s.deals.length) {
      deals.push(
        ...s.deals.map((d) => ({
          userId,
          contactId,
          title: d.title,
          valueMinor: d.value * 100,
          stage: d.stage,
          // Deals still in Lead were created there; others moved on a few days after creation.
          createdAt: new Date(now - (d.daysAgo + (d.stage === "lead" ? 0 : 3)) * DAY),
          stageChangedAt: new Date(now - d.daysAgo * DAY),
        })),
      );
    }
    if (s.notes.length) {
      notes.push(
        ...s.notes.map((n) => ({
          userId,
          contactId,
          body: n.body,
          createdAt: new Date(now - n.daysAgo * DAY),
        })),
      );
    }
    if (s.followUps.length) {
      followUps.push(
        ...s.followUps.map((f) => ({
          userId,
          contactId,
          title: f.title,
          dueOn: addDays(todayIso, f.inDays),
        })),
      );
    }
  }
  // A libSQL batch is atomic and avoids one remote round trip per contact and relation.
  await db.batch([
    db.insert(schema.contacts).values(contacts),
    db.insert(schema.deals).values(deals),
    db.insert(schema.notes).values(notes),
    db.insert(schema.followUps).values(followUps),
  ]);
}
