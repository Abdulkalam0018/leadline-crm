import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowDownIcon,
  ArrowUpRightIcon,
  CalendarClockIcon,
  FeatherIcon,
  FilesIcon,
  LockKeyholeIcon,
  PanelLeftIcon,
  SunIcon,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { Logo, LogoMark } from "@/components/logo";
import { ContactAvatar } from "@/components/contact-avatar";
import { DemoButton } from "@/components/demo-button";
import { FeaturePreview } from "@/components/feature-preview";
import "./landing.css";

export default async function Home({ searchParams }: { searchParams: Promise<{ demo?: string | string[] }> }) {
  const { demo } = await searchParams;
  if (await getCurrentUser()) redirect("/today");
  return (
    <div className="landing">
      <header className="landing-nav">
        <div className="landing-width">
          <Logo />
          <nav aria-label="Product navigation">
            <a href="#product">Product</a>
            <a href="#features">Features</a>
            <a href="#how">How it works</a>
          </nav>
          <div className="flex items-center gap-3 sm:gap-6">
            <Link className="text-sm" href="/login">
              Sign in
            </Link>
            <DemoButton compact>Try the demo</DemoButton>
          </div>
        </div>
      </header>
      <main>
        <section className="landing-width hero" id="product">
          <div className="hero-copy enter">
            <p className="hero-eyebrow">
              <span />A better way to manage client relationships.
            </p>
            <h1>
              Good relationships.
              <br />
              <em>Great follow-through.</em>
            </h1>
            <p className="hero-description">
              The AI-powered CRM for independent professionals. Keep client conversations, follow-ups and opportunities
              together, and know exactly who needs you next.
            </p>
            <div className="hero-actions">
              <DemoButton>Try the interactive demo</DemoButton>
              <a className="how-link" href="#how">
                See how it works <ArrowDownIcon />
              </a>
            </div>
            {demo === "limit" || demo === "busy" ? (
              <p role="alert" className="mt-4 text-sm text-late">
                Demo accounts are busy. Try again in 15 minutes or{" "}
                <Link href="/signup" className="underline">
                  create an account
                </Link>
                .
              </p>
            ) : (
              <p className="demo-footnote">
                <LockKeyholeIcon />
                Private sample workspace <span aria-hidden="true">·</span> No sign-up needed
              </p>
            )}
          </div>
          <ProductPreview />
        </section>

        <section className="problem-section" id="how">
          <div className="landing-width">
            <p className="eyebrow">How it works</p>
            <h2 className="editorial">A little more room for the work.</h2>
            <div className="problem-list">
              <article>
                <CalendarClockIcon />
                <h3>Catch the quiet follow-ups.</h3>
                <p>Open Today to see who&rsquo;s waiting, what you promised and when to get back in touch.</p>
              </article>
              <article>
                <FilesIcon />
                <h3>Keep the whole story.</h3>
                <p>
                  Bring emails, notes and opportunities into one client record. Pick up the thread before your next
                  call.
                </p>
              </article>
              <article>
                <FeatherIcon />
                <h3>Make the reply easier.</h3>
                <p>Start with a draft grounded in your notes. Give it your voice and open it in your email app.</p>
              </article>
            </div>
          </div>
        </section>
        <section id="features" className="landing-width showcase">
          <p className="eyebrow">Inside Leadline</p>
          <h2 className="editorial">Explore the workspace.</h2>
          <FeaturePreview group="work" />
          <FeaturePreview group="intelligence" />
        </section>
        <section className="landing-cta">
          <div className="landing-width">
            <h2 className="editorial">
              Spend less time managing clients.
              <br />
              <em>More time building relationships.</em>
            </h2>
            <DemoButton>Open the demo</DemoButton>
          </div>
        </section>
      </main>
      <footer className="landing-width flex flex-wrap items-center justify-between gap-4 py-7">
        <Logo />
        <Link href="/signup" className="inline-flex items-center gap-2 text-sm">
          Create an account <ArrowUpRightIcon className="size-4" />
        </Link>
      </footer>
    </div>
  );
}

/** A readable excerpt from the sample workspace. The demo button opens its working counterpart. */
function ProductPreview() {
  return (
    <figure
      className="hero-plate enter"
      aria-label="A preview of Today with sample contacts and a relationship briefing"
    >
      <div className="plate-caption">
        <span className="inline-flex items-center gap-2">
          <span className="live-dot" />
          Workspace preview
        </span>
        <span>Today</span>
      </div>
      <div className="folio">
        <div className="folio-bar">
          <span className="flex items-center gap-2">
            <LogoMark className="size-4" />
            Leadline
          </span>
          <span className="flex items-center gap-2">
            <PanelLeftIcon className="size-3" /> Today
          </span>
        </div>
        <div className="folio-content">
          <p className="preview-label">
            <SunIcon /> Daily briefing
          </p>
          <p className="editorial folio-title">Two people are waiting on you.</p>
          <p className="folio-summary">$21.9K in play across 4 open deals.</p>
          <div className="folio-rows">
            {[
              { name: "Aisha Bello", task: "Share two landing page case studies", status: "3 days late", tone: "late" },
              { name: "Priya Raman", task: "Ask if proposal v2 works", status: "Today", tone: "due" },
            ].map((r) => (
              <div className="folio-row" key={r.name}>
                <ContactAvatar name={r.name} />
                <div className="min-w-0">
                  <p>{r.name}</p>
                  <small>{r.task}</small>
                </div>
                <span className={r.tone}>{r.status}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="brief-slip">
        <div className="slip-icon">
          <FeatherIcon />
        </div>
        <div>
          <p className="preview-label">Brief Me</p>
          <p>Priya&rsquo;s proposal is ready for a check-in.</p>
        </div>
      </div>
      <figcaption>Preview with sample data</figcaption>
    </figure>
  );
}
