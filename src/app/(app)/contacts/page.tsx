import type { Metadata } from "next";
import Link from "next/link";
import { ClipboardPasteIcon, SearchIcon, UserPlusIcon } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { listContacts } from "@/lib/data";
import { formatMoney } from "@/lib/money";
import { todayIn } from "@/lib/dates";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ContactAvatar } from "@/components/contact-avatar";
import { DueChip } from "@/components/follow-up-list";

export const metadata: Metadata = { title: "Contacts" };

export default async function ContactsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const user = await requireUser();
  const raw = (await searchParams).q;
  const q = (Array.isArray(raw) ? raw[0] : raw) ?? "";
  const contacts = await listContacts(user.id, q);
  const today = todayIn(user.timeZone);

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold">Your relationships.</h1>
          <p className="mt-1 text-sm text-muted-foreground">{contacts.length} {q ? "matching " : ""}contact{contacts.length === 1 ? "" : "s"} in your directory.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" asChild>
            <Link href="/contacts/capture">
              <ClipboardPasteIcon /> Paste an email
            </Link>
          </Button>
          <Button asChild>
            <Link href="/contacts/new">
              <UserPlusIcon /> Add contact
            </Link>
          </Button>
        </div>
      </header>

      <form role="search" className="flex max-w-md gap-2">
        <label htmlFor="q" className="sr-only">
          Search contacts
        </label>
        <div className="relative flex-1">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input id="q" name="q" defaultValue={q} placeholder="Search by name, company or email" className="h-9 bg-card pl-8" />
        </div>
        <Button variant="outline" className="h-9">
          Search
        </Button>
      </form>

      {contacts.length === 0 ? (
        <Card className="items-center p-10 text-center">
          {q ? (
            <p className="text-muted-foreground">
              No contacts match &ldquo;{q}&rdquo;.{" "}
              <Link href="/contacts" className="font-semibold text-brand hover:underline">
                Clear the search
              </Link>
            </p>
          ) : (
            <>
              <p className="text-xl font-extrabold">Every great client relationship starts somewhere.</p>
              <Link href="/contacts/new" className="text-brand underline">Add your first contact</Link><Link href="/contacts/capture" className="text-brand underline">Paste an email</Link>
            </>
          )}
        </Card>
      ) : (
        <Card className="overflow-x-auto py-0">
          <table className="directory w-full text-left text-sm">
            <thead className="border-b bg-muted/40 text-xs text-muted-foreground">
              <tr>
                <th scope="col" className="px-5 py-3 font-semibold">Name</th>
                <th scope="col" className="px-5 py-3 font-semibold">Company</th>
                <th scope="col" className="px-5 py-3 text-right font-semibold">Open deals</th>
                <th scope="col" className="px-5 py-3 font-semibold">Next follow-up</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {contacts.map((c) => (
                <tr key={c.id} className="transition-colors hover:bg-muted/40">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <ContactAvatar name={c.name} />
                      <div className="min-w-0">
                        <Link href={`/contacts/${c.id}`} className="font-semibold hover:underline">
                          {c.name}
                        </Link>
                        {c.email && <p className="truncate text-xs text-muted-foreground">{c.email}</p>}
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    {c.company ?? <span className="text-muted-foreground">–</span>}
                    {c.role && <p className="text-xs text-muted-foreground">{c.role}</p>}
                  </td>
                  <td className="px-5 py-3 text-right tabular">
                    {c.openDealCount > 0 ? (
                      <>
                        <span className="font-semibold">{formatMoney(c.openValueMinor, user.currency)}</span>
                        <p className="text-xs text-muted-foreground">
                          {c.openDealCount} {c.openDealCount === 1 ? "deal" : "deals"}
                        </p>
                      </>
                    ) : (
                      <span className="text-muted-foreground">–</span>
                    )}
                  </td>
                  <td className="px-5 py-3">
                    {c.nextFollowUp ? (
                      <div className="flex items-center gap-2">
                        <DueChip dueOn={c.nextFollowUp.dueOn} today={today} />
                        <span className="text-xs">{c.nextFollowUp.title}</span>
                      </div>
                    ) : (
                      <span className="text-xs text-muted-foreground">None planned</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
