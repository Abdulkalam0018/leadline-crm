// A recent-activity feed built from what the database already records, newest first.
import type { Stage } from "@/db/schema";
import { STAGE_INFO } from "./pipeline";

export type ActivityItem = {
  id: string;
  at: Date;
  kind: "contact" | "note" | "deal" | "stage" | "done";
  text: string;
  contactId: string;
};

type Input = {
  contacts: { id: string; name: string; createdAt: Date }[];
  notes: { id: string; contactId: string; contactName: string; body: string; createdAt: Date }[];
  deals: {
    id: string;
    contactId: string;
    title: string;
    stage: Stage;
    createdAt: Date;
    stageChangedAt: Date;
  }[];
  done: { id: string; contactId: string; contactName: string; title: string; doneAt: Date }[];
};

export function buildActivity(input: Input, limit = 8): ActivityItem[] {
  const items: ActivityItem[] = [];
  for (const c of input.contacts) {
    items.push({ id: `c-${c.id}`, at: c.createdAt, kind: "contact", text: `Added ${c.name}`, contactId: c.id });
  }
  for (const n of input.notes) {
    const snippet = n.body.length > 70 ? `${n.body.slice(0, 70).trimEnd()}…` : n.body;
    items.push({ id: `n-${n.id}`, at: n.createdAt, kind: "note", text: `Note on ${n.contactName}: ${snippet}`, contactId: n.contactId });
  }
  for (const d of input.deals) {
    items.push({ id: `d-${d.id}`, at: d.createdAt, kind: "deal", text: `New deal: ${d.title}`, contactId: d.contactId });
    // A stage change at least a minute after creation is a move, not the initial stage.
    if (d.stageChangedAt.getTime() - d.createdAt.getTime() > 60_000) {
      const verb = d.stage === "won" ? "Won" : d.stage === "lost" ? "Lost" : `Moved to ${STAGE_INFO[d.stage].label}:`;
      items.push({ id: `s-${d.id}`, at: d.stageChangedAt, kind: d.stage === "won" ? "done" : "stage", text: `${verb} ${d.title}`, contactId: d.contactId });
    }
  }
  for (const f of input.done) {
    items.push({ id: `f-${f.id}`, at: f.doneAt, kind: "done", text: `Done: ${f.title} (${f.contactName})`, contactId: f.contactId });
  }
  return items.sort((a, b) => b.at.getTime() - a.at.getTime()).slice(0, limit);
}
