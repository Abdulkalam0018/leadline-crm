import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRightIcon, ClipboardPasteIcon, DatabaseIcon, SunIcon, UserPlusIcon } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { countContacts, listActivitySources, listDealsWithContacts, listOpenFollowUps } from "@/lib/data";
import { daysBetween, formatTimestamp, todayIn } from "@/lib/dates";
import { formatMoney, formatMoneyCompact } from "@/lib/money";
import { STAGE_INFO, OPEN_STAGES, summarize, totalsByStage, wonByWeek } from "@/lib/pipeline";
import { moneyLine, peopleWaiting } from "@/lib/headline";
import { buildActivity } from "@/lib/activity";
import { loadSampleData } from "@/app/actions/crm";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FollowUpList, type FollowUpRow } from "@/components/follow-up-list";
import { RevenueChart } from "@/components/revenue-chart";
import { SubmitButton } from "@/components/form-bits";

export const metadata: Metadata = { title: "Today" };

const STAGE_BAR: Record<string, string> = {
  lead: "bg-stage-lead",
  qualified: "bg-stage-qualified",
  proposal: "bg-stage-proposal",
};

function greeting(timeZone: string): string {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone }).format(new Date()),
  );
  return hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
}

export default async function TodayPage() {
  const user = await requireUser();
  const today = todayIn(user.timeZone);
  const [contactCount, followUps, deals, activitySrc] = await Promise.all([
    countContacts(user.id),
    listOpenFollowUps(user.id),
    listDealsWithContacts(user.id),
    listActivitySources(user.id),
  ]);

  if (contactCount === 0) return <EmptyToday name={user.name} />;

  const openDealFor = new Map<string, string>();
  for (const d of deals) {
    if (STAGE_INFO[d.stage].open && !openDealFor.has(d.contactId)) {
      openDealFor.set(d.contactId, `${formatMoney(d.valueMinor, user.currency)} in ${STAGE_INFO[d.stage].label}`);
    }
  }
  const rows: FollowUpRow[] = followUps.map((f) => ({ ...f, dealLabel: openDealFor.get(f.contactId) ?? null }));
  const due = rows.filter((f) => f.dueOn <= today);
  const week = rows.filter((f) => f.dueOn > today && daysBetween(today, f.dueOn) <= 7);
  const overdue = due.filter((f) => f.dueOn < today).length;
  const waiting = new Set(due.map((f) => f.contactId)).size;

  const localDate = (d: Date) => todayIn(user.timeZone, d);
  const summary = summarize(deals, today.slice(0, 7), (d) => localDate(d).slice(0, 7));
  const totals = totalsByStage(deals);
  const weeks = wonByWeek(deals, today, localDate);
  const won90 = weeks.reduce((s, w) => s + w.valueMinor, 0);
  const openMax = Math.max(1, ...totals.filter((t) => STAGE_INFO[t.stage].open).map((t) => t.valueMinor));
  const activity = buildActivity(activitySrc, 7);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="editorial text-[clamp(2rem,3.2vw,2.75rem)]">
            {greeting(user.timeZone)}, {user.name.split(" ")[0]}.
          </p>
          <p className="mt-2 text-sm text-muted-foreground">Here&rsquo;s what deserves your attention today.</p>
        </div>
        <time dateTime={today} className="text-xs text-muted-foreground">
          {new Date(`${today}T12:00:00Z`).toLocaleDateString("en-GB", {
            weekday: "long",
            day: "numeric",
            month: "long",
            timeZone: "UTC",
          })}
        </time>
      </header>
      <section className="briefing-cover">
        <div className="relative z-[1]">
          <p className="eyebrow flex items-center gap-2">
            <SunIcon className="size-4" />
            Daily briefing
          </p>
          <h1 className="mt-3 text-2xl sm:text-3xl">{peopleWaiting(waiting)}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {moneyLine(summary.openCount, formatMoneyCompact(summary.openValueMinor, user.currency))}
          </p>
          {due.length > 0 && (
            <Button asChild className="mt-4">
              <Link href="/focus">
                Start Focus Mode<span className="sr-only"> — Work through {due.length} follow-ups</span>{" "}
                <ArrowRightIcon />
              </Link>
            </Button>
          )}
        </div>
      </section>
      <section aria-label="Key numbers" className="metric-strip">
        <Kpi
          label="Open pipeline"
          value={formatMoney(summary.openValueMinor, user.currency)}
          note={`${summary.openCount} open deal${summary.openCount === 1 ? "" : "s"}`}
        />
        <Kpi
          label="Won this month"
          value={formatMoney(summary.wonThisMonthMinor, user.currency)}
          note={`${summary.wonThisMonthCount} deal${summary.wonThisMonthCount === 1 ? "" : "s"}`}
          good={summary.wonThisMonthCount > 0}
        />
        <Kpi
          label="Win rate"
          value={summary.winRate === null ? "–" : `${Math.round(summary.winRate * 100)}%`}
          note="Won vs lost, all time"
        />
        <Kpi
          label="Follow-ups due"
          value={String(due.length)}
          note={overdue ? `${overdue} overdue` : "None overdue"}
          bad={overdue > 0}
        />
      </section>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(260px,1fr)]">
        <div className="min-w-0 space-y-5">
          <Card className="gap-0 py-0">
            <Tabs defaultValue="due" className="gap-0">
              <div className="space-y-4 border-b px-4 pt-5 pb-3 sm:px-5">
                <h2 className="editorial text-2xl">Who needs your attention?</h2>
                <TabsList>
                  <TabsTrigger value="due">Due ({due.length})</TabsTrigger>
                  <TabsTrigger value="week">
                    <span className="sm:hidden">Week</span>
                    <span className="hidden sm:inline">Next 7 days</span> ({week.length})
                  </TabsTrigger>
                  <TabsTrigger value="all">All ({rows.length})</TabsTrigger>
                </TabsList>
              </div>
              <TabsContent value="due">
                <FollowUpList items={due} today={today} emptyText="You’re all caught up." />
              </TabsContent>
              <TabsContent value="week">
                <FollowUpList items={week} today={today} emptyText="Nothing planned for the next 7 days." />
              </TabsContent>
              <TabsContent value="all">
                <FollowUpList items={rows} today={today} emptyText="No open follow-ups." />
              </TabsContent>
            </Tabs>
          </Card>

          <Card className="gap-2">
            <CardHeader>
              <CardTitle className="text-sm font-extrabold">Recent activity</CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="space-y-3">
                {activity.map((a) => (
                  <li key={a.id} className="flex gap-3 text-sm">
                    <span
                      aria-hidden="true"
                      className={`mt-1.5 size-2 shrink-0 rounded-full ${
                        a.kind === "done"
                          ? "bg-brand"
                          : a.kind === "stage"
                            ? "bg-stage-qualified"
                            : a.kind === "note"
                              ? "bg-stage-proposal"
                              : "bg-stage-lead"
                      }`}
                    />
                    <div className="min-w-0">
                      <Link href={`/contacts/${a.contactId}`} className="line-clamp-2 hover:underline">
                        {a.text}
                      </Link>
                      <p className="text-xs text-muted-foreground">{formatTimestamp(a.at, user.timeZone)}</p>
                    </div>
                  </li>
                ))}
                {activity.length === 0 && <li className="text-sm text-muted-foreground">Nothing yet.</li>}
              </ol>
            </CardContent>
          </Card>
        </div>
        <div className="space-y-5">
          <Card id="revenue" className="scroll-mt-20 gap-2">
            <CardHeader>
              <CardTitle>Revenue won</CardTitle>
              <CardDescription>
                <span className="text-xl font-extrabold text-foreground tabular">
                  {formatMoney(won90, user.currency)}
                </span>{" "}
                in the last 12 weeks
              </CardDescription>
            </CardHeader>
            <CardContent>
              <RevenueChart weeks={weeks} currency={user.currency} />
            </CardContent>
          </Card>

          <Card className="gap-3">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-extrabold">Open pipeline</CardTitle>
              <Link
                href="/pipeline"
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
              >
                Open board <ArrowRightIcon className="size-3" />
              </Link>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {OPEN_STAGES.map((stage) => {
                const t = totals.find((x) => x.stage === stage)!;
                return (
                  <div key={stage} className="grid grid-cols-[5.5rem_1fr] items-center gap-3 text-sm">
                    <span className="font-semibold text-muted-foreground">{STAGE_INFO[stage].label}</span>
                    <div>
                      <p className="mb-1 text-right text-xs tabular">
                        {formatMoneyCompact(t.valueMinor, user.currency)} · {t.count}
                      </p>
                      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                        <div
                          className={`h-full rounded-full ${STAGE_BAR[stage]}`}
                          style={{ width: `${(100 * t.valueMinor) / openMax}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Kpi({
  label,
  value,
  note,
  good,
  bad,
}: {
  label: string;
  value: string;
  note: string;
  good?: boolean;
  bad?: boolean;
}) {
  return (
    <div className="space-y-1">
      <p className="text-xs font-semibold text-muted-foreground">{label}</p>
      <p className="editorial text-3xl tabular">{value}</p>
      <p className={`text-xs font-semibold ${bad ? "text-late" : good ? "text-brand" : "text-muted-foreground"}`}>
        {note}
      </p>
    </div>
  );
}

function EmptyToday({ name }: { name: string }) {
  return (
    <div className="mx-auto max-w-4xl py-6 text-center">
      <div className="grove-strip mb-8" aria-hidden="true" />
      <h1 className="text-4xl font-extrabold">Welcome, {name.split(" ")[0]}.</h1>
      <p className="mx-auto mt-3 max-w-lg text-muted-foreground">
        Leadline fills this page with the people to follow up with and the money in your pipeline. Start by adding
        someone you&rsquo;re talking to.
      </p>
      <div className="mt-8 grid gap-3 sm:grid-cols-3">
        <Link
          href="/contacts/capture"
          className="rounded-xl border bg-card p-5 text-left transition-colors hover:border-brand"
        >
          <ClipboardPasteIcon className="size-5 text-brand" />
          <p className="mt-3 font-bold">Paste an email</p>
          <p className="text-sm text-muted-foreground">AI fills in the contact, deal and next step.</p>
        </Link>
        <Link
          href="/contacts/new"
          className="rounded-xl border bg-card p-5 text-left transition-colors hover:border-brand"
        >
          <UserPlusIcon className="size-5" />
          <p className="mt-3 font-bold">Add a contact</p>
          <p className="text-sm text-muted-foreground">Type the details yourself.</p>
        </Link>
        <form action={loadSampleData} className="rounded-xl border bg-card p-5 text-left">
          <DatabaseIcon className="size-5" />
          <p className="mt-3 font-bold">Try sample data</p>
          <p className="mb-3 text-sm text-muted-foreground">Eight sample clients to explore.</p>
          <SubmitButton variant="secondary" pendingText="Loading…">
            Load sample data
          </SubmitButton>
        </form>
      </div>
    </div>
  );
}
