import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeftIcon, MailIcon, PhoneIcon } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getContact } from "@/lib/data";
import { aiConfigured } from "@/lib/ai";
import { formatMoney } from "@/lib/money";
import { STAGE_DOT, STAGE_INFO } from "@/lib/pipeline";
import { formatTimestamp, todayIn } from "@/lib/dates";
import { deleteDeal, deleteFollowUp, deleteNote } from "@/app/actions/crm";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { NewDealForm } from "@/components/deal-form";
import { FollowUpCheck } from "@/components/follow-up-check";
import { ConfirmButton } from "@/components/confirm-button";
import { ContactAvatar } from "@/components/contact-avatar";
import { DueChip } from "@/components/follow-up-list";
import { NoteForm } from "./note-form";
import { FollowUpForm } from "./follow-up-form";
import { BriefPanel } from "./brief-panel";
import { EmailDraft } from "./email-draft";
import { EditContactSheet } from "./edit-contact-sheet";

export const metadata: Metadata = { title: "Contact" };

export default async function ContactPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const data = await getContact(user.id, id);
  if (!data) notFound();

  const { contact, deals, notes, followUps } = data;
  const today = todayIn(user.timeZone);
  const open = followUps.filter((f) => !f.doneAt);
  const done = followUps.filter((f) => f.doneAt);
  const ai = aiConfigured();
  const openValue = deals.filter((d) => STAGE_INFO[d.stage].open).reduce((s, d) => s + d.valueMinor, 0);

  return (
    <div className="space-y-6">
      <Link
        href="/contacts"
        className="inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground"
      >
        <ArrowLeftIcon className="size-4" /> Back to contacts
      </Link>

      <header className="flex flex-wrap items-center gap-4 border-b pb-6">
        <ContactAvatar name={contact.name} className="size-14 text-lg" />
        <div className="min-w-0 flex-1">
          <h1 className="break-words text-3xl sm:text-4xl">{contact.name}</h1>
          <p className="text-muted-foreground">
            {[contact.role, contact.company].filter(Boolean).join(" at ") || "No company yet"}
          </p>
        </div>
        <div className="flex max-w-full flex-wrap items-center gap-2 [&_a]:max-w-full [&_a]:whitespace-normal [&_a]:break-all">
          {openValue > 0 && (
            <span className="rounded-lg bg-brand-soft px-3 py-1.5 text-sm font-bold text-brand tabular">
              {formatMoney(openValue, user.currency)} open
            </span>
          )}
          {contact.email && (
            <Button variant="outline" size="sm" asChild>
              <a href={`mailto:${contact.email}`}>
                <MailIcon /> {contact.email}
              </a>
            </Button>
          )}
          {contact.phone && (
            <Button variant="outline" size="sm" asChild>
              <a href={`tel:${contact.phone.replace(/\s/g, "")}`}>
                <PhoneIcon /> {contact.phone}
              </a>
            </Button>
          )}
          {ai && (
            <Button variant="brand" size="sm" asChild className="xl:hidden">
              <a href="#brief-h">View briefing</a>
            </Button>
          )}
          <EditContactSheet contact={contact} />
        </div>
      </header>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Card className="gap-4">
            <CardHeader>
              <CardTitle id="notes-h" className="text-sm font-extrabold">
                Notes
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <NoteForm contactId={contact.id} />
              <ol className="space-y-4">
                {notes.map((n) => (
                  <li key={n.id} className="group relative border-l-2 border-border pl-4">
                    <span
                      aria-hidden="true"
                      className="absolute top-1.5 -left-[5px] size-2 rounded-full bg-stage-proposal"
                    />
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">{n.body}</p>
                    <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
                      <time dateTime={n.createdAt.toISOString()}>{formatTimestamp(n.createdAt, user.timeZone)}</time>
                      <form
                        action={deleteNote}
                        className="opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100"
                      >
                        <input type="hidden" name="noteId" value={n.id} />
                        <ConfirmButton message="Delete this note?">Delete</ConfirmButton>
                      </form>
                    </div>
                  </li>
                ))}
                {notes.length === 0 && (
                  <li className="text-sm text-muted-foreground">No notes yet. Write down what you talked about.</li>
                )}
              </ol>
            </CardContent>
          </Card>
          <Card className="gap-4">
            <CardHeader>
              <CardTitle id="deals-h" className="text-sm font-extrabold">
                Deals
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <ul className="divide-y">
                {deals.map((d) => (
                  <li key={d.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">{d.title}</p>
                      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <span aria-hidden="true" className={`size-2 rounded-full ${STAGE_DOT[d.stage]}`} />
                        {STAGE_INFO[d.stage].label}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-bold tabular">{formatMoney(d.valueMinor, user.currency)}</span>
                      <form action={deleteDeal}>
                        <input type="hidden" name="dealId" value={d.id} />
                        <ConfirmButton message="Delete this deal?" label={`Delete ${d.title}`}>
                          Delete
                        </ConfirmButton>
                      </form>
                    </div>
                  </li>
                ))}
                {deals.length === 0 && (
                  <li className="py-2 text-sm text-muted-foreground">No deals with {contact.name} yet.</li>
                )}
              </ul>
              <details>
                <summary className="cursor-pointer text-sm font-semibold text-brand">+ Add a deal</summary>
                <div className="mt-3">
                  <NewDealForm contactId={contact.id} />
                </div>
              </details>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <BriefPanel contactId={contact.id} enabled={ai} />
          <Card className="gap-4">
            <CardHeader>
              <CardTitle id="fu-h" className="text-sm font-extrabold">
                Follow-ups
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <ul className="space-y-1">
                {open.map((f) => (
                  <li key={f.id} className="group flex items-center gap-3 rounded-lg py-1.5">
                    <FollowUpCheck id={f.id} done={false} title={f.title} />
                    <p className="min-w-0 flex-1 text-sm font-semibold">{f.title}</p>
                    <DueChip dueOn={f.dueOn} today={today} />
                    <form action={deleteFollowUp}>
                      <input type="hidden" name="followUpId" value={f.id} />
                      <ConfirmButton message="Delete this follow-up?" label={`Delete ${f.title}`}>
                        Delete
                      </ConfirmButton>
                    </form>
                  </li>
                ))}
                {open.length === 0 && (
                  <li className="text-sm text-muted-foreground">Nothing planned. Add the next step below.</li>
                )}
              </ul>
              <div className="border-t pt-4">
                <FollowUpForm contactId={contact.id} defaultDue={today} />
              </div>
              {done.length > 0 && (
                <details className="text-sm">
                  <summary className="cursor-pointer text-muted-foreground">{done.length} done</summary>
                  <ul className="mt-2 space-y-1.5">
                    {done.map((f) => (
                      <li key={f.id} className="flex items-center gap-3">
                        <FollowUpCheck id={f.id} done title={f.title} />
                        <span className="text-muted-foreground line-through">{f.title}</span>
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </CardContent>
          </Card>

          <EmailDraft contactId={contact.id} email={contact.email} enabled={ai} />
        </div>
      </div>
    </div>
  );
}
