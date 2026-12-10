import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRightIcon,
  ClipboardPasteIcon,
  CommandIcon,
  KanbanSquareIcon,
  MailIcon,
  SparklesIcon,
  TargetIcon,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { startDemo } from "./actions/auth";
import { Logo } from "@/components/logo";
import { TimeZoneInput } from "@/components/time-zone-input";
import { SubmitButton } from "@/components/form-bits";
import { Button } from "@/components/ui/button";
import { ContactAvatar } from "@/components/contact-avatar";

const FEATURES = [
  {
    icon: ClipboardPasteIcon,
    title: "Paste an email, get a contact",
    text: "Drop in an email thread or a signature. AI fills in the person, the company, the deal and its value, and the next step with a real date.",
  },
  {
    icon: SparklesIcon,
    title: "A brief before every call",
    text: "One click reads the notes, deals and follow-ups and tells you where things stand, what could go wrong, and what to do next.",
  },
  {
    icon: TargetIcon,
    title: "Focus mode",
    text: "Work through today's follow-ups one at a time, each with an email already drafted from your notes. Send, snooze or skip.",
  },
  {
    icon: CommandIcon,
    title: "Ask Leadline anything",
    text: "“Which deals have gone quiet?” “How much could I close this month?” Answers come from your own data, written as you watch.",
  },
  {
    icon: KanbanSquareIcon,
    title: "A pipeline you can drag",
    text: "Five stages from lead to won, with totals per column and an Undo on every move.",
  },
  {
    icon: MailIcon,
    title: "Emails that sound like you",
    text: "Pick “Chase the proposal” and get a short, specific email that mentions the real details, ready to open in your mail app.",
  },
];

export default async function Home({ searchParams }: { searchParams: Promise<{ demo?: string | string[] }> }) {
  const demo = (await searchParams).demo;
  const demoNotice =
    demo === "limit"
      ? "Too many demo accounts from this network. Try again in 15 minutes, or create an account."
      : demo === "busy"
        ? "Demo accounts are busy right now. Try again within 15 minutes, or create an account."
        : null;
  if (await getCurrentUser()) redirect("/today");

  return (
    <div className="min-h-dvh bg-background">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <Logo />
        <nav className="flex items-center gap-2">
          <Button variant="ghost" asChild>
            <Link href="/login">Log in</Link>
          </Button>
          <Button asChild>
            <Link href="/signup">Create account</Link>
          </Button>
        </nav>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pt-10 pb-20 sm:px-8 lg:grid-cols-[1fr_1.05fr]">
          <div>
            <p className="inline-flex items-center gap-1.5 rounded-full border bg-card px-3 py-1 text-xs font-bold">
              <SparklesIcon className="size-3.5 text-brand" /> CRM with an AI assistant, for freelancers
            </p>
            <h1 className="mt-5 text-5xl leading-[1.02] font-extrabold tracking-tight sm:text-6xl">
              Know who to follow up with. Let AI write the email.
            </h1>
            <p className="mt-5 max-w-lg text-lg text-muted-foreground">
              Leadline keeps your clients, deals and notes in one place, tells you every morning who&rsquo;s waiting on
              you, and drafts the follow-up from what you already know about them.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <form action={startDemo}>
                <TimeZoneInput />
                <SubmitButton size="lg" className="h-11 px-5 text-base" pendingText="Setting up…">
                  Try it with sample data <ArrowRightIcon />
                </SubmitButton>
              </form>
              <Button variant="outline" size="lg" className="h-11 px-5 text-base" asChild>
                <Link href="/signup">Start with an empty account</Link>
              </Button>
            </div>
            {demoNotice ? (
              <p role="alert" className="mt-3 text-sm font-semibold text-destructive">
                {demoNotice}
              </p>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">No sign-up needed: the demo opens a private account with eight sample clients.</p>
            )}
          </div>

          <ProductPreview />
        </section>

        <section className="border-t bg-card">
          <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
            <h2 className="max-w-xl text-3xl font-extrabold">Less admin. More replies sent on time.</h2>
            <div className="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((f) => (
                <div key={f.title}>
                  <span className="grid size-10 place-items-center rounded-xl bg-brand-soft text-brand">
                    <f.icon className="size-5" />
                  </span>
                  <h3 className="mt-4 font-extrabold">{f.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{f.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-sm text-muted-foreground sm:px-8">
        <Logo className="text-base text-foreground" />
        <span>Built with Next.js, SQLite (libSQL), shadcn/ui and Claude.</span>
      </footer>
    </div>
  );
}

/** A static sketch of the Today screen with the assistant open. */
function ProductPreview() {
  return (
    <div aria-label="Preview of Leadline" role="img" className="relative">
      <div aria-hidden="true" className="absolute -inset-6 -z-10 rounded-[2rem] bg-gradient-to-br from-brand/20 via-transparent to-stage-qualified/20 blur-2xl" />
      <div className="overflow-hidden rounded-2xl border bg-card shadow-2xl shadow-black/10">
        <div className="flex items-center gap-1.5 border-b bg-muted/50 px-4 py-2.5">
          <span className="size-2.5 rounded-full bg-[#ff5f57]" />
          <span className="size-2.5 rounded-full bg-[#febc2e]" />
          <span className="size-2.5 rounded-full bg-[#28c840]" />
          <span className="ml-3 text-xs text-muted-foreground">Today</span>
        </div>
        <div className="grid grid-cols-[1fr_13rem]">
          <div className="space-y-3 p-4">
            <p className="text-lg font-extrabold">Two people are waiting on you.</p>
            <div className="grid grid-cols-3 gap-2">
              {[
                ["Open pipeline", "$21,900"],
                ["Won this month", "$4,200"],
                ["Win rate", "83%"],
              ].map(([k, v]) => (
                <div key={k} className="rounded-lg border p-2">
                  <p className="text-[10px] text-muted-foreground">{k}</p>
                  <p className="text-sm font-extrabold">{v}</p>
                </div>
              ))}
            </div>
            <div className="divide-y rounded-lg border">
              {[
                ["Aisha Bello", "Share two case studies", "3 days late", "late"],
                ["Priya Raman", "Ask if proposal v2 works", "today", "due"],
                ["Elena Petrova", "Book an intro call", "tomorrow", "later"],
              ].map(([who, what, when, tone]) => (
                <div key={who} className="flex items-center gap-2 px-2.5 py-2">
                  <ContactAvatar name={who} className="size-6 text-[9px]" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold">{what}</p>
                    <p className="text-[10px] text-muted-foreground">{who}</p>
                  </div>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                      tone === "late" ? "bg-late-soft text-late" : tone === "due" ? "bg-due-soft text-due" : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {when}
                  </span>
                </div>
              ))}
            </div>
            <div className="flex h-16 items-end gap-1">
              {[20, 35, 10, 55, 40, 0, 65, 30, 80, 45, 60, 35].map((h, i) => (
                <span key={i} className="flex-1 rounded-t bg-brand/80" style={{ height: `${h}%` }} />
              ))}
            </div>
          </div>
          <div className="flex flex-col border-l bg-muted/30 p-3">
            <p className="flex items-center gap-1 text-xs font-bold">
              <SparklesIcon className="size-3 text-brand" /> Ask Leadline
            </p>
            <p className="mt-3 self-end rounded-xl rounded-br-sm bg-primary px-2.5 py-1.5 text-[11px] text-primary-foreground">
              Who should I chase first?
            </p>
            <p className="mt-2 rounded-xl rounded-bl-sm bg-card px-2.5 py-2 text-[11px] leading-snug shadow-xs">
              <b>Priya Raman.</b> Proposal v2 ($6,800) has had no reply for 4 days and it&rsquo;s $900 over her budget.
              Offer delivery slots as phase two.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
