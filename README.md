# Leadline

A CRM for freelancers with an AI assistant built in. Keep your clients, deals and notes in one
place, see every morning who you need to follow up with, and let AI handle the paperwork:

- **Ask Leadline.** A chat panel (or type a question into ⌘K) that answers questions about your
  own clients as it writes: "Which deals have gone quiet?", "How much could I close this month?",
  "Write a check-in email to Aisha".
- **Focus mode.** Work through today's follow-ups one at a time. Each comes with the reasons it
  matters now and an email already drafted from your notes: open it in your mail app and mark it
  done, snooze it, or skip.
- **Paste an email → get a contact.** Paste an email thread, meeting notes or a signature. AI
  pulls out the person, a note, any deal being discussed and the next step. You check
  everything before it's saved.
- **Brief me.** One click reads a contact's notes, deals and follow-ups and says where the
  relationship stands, what could go wrong, and the one next step that matters. The suggested
  follow-up can be scheduled in one click.
- **Draft the follow-up.** Pick "Chase the proposal" (or type what you want) and get a short email
  that uses real details from the record. Open it in your mail app or copy it.

The rest is a complete CRM that works without AI: sign-up and login, contacts with search, a
drag-and-drop deal pipeline, a notes timeline and follow-up reminders. The Today dashboard leads
with a sentence like *"Two people are waiting on you. $21.9K is in play across 4 open deals."*,
then key numbers, the follow-up list, revenue won per week, the open funnel and recent activity.

It's built to feel like a modern product: a ⌘K command palette (search clients, run actions, ask
the AI), "G then T/P/C/F" keyboard navigation, toasts with Undo after ticking off a follow-up or
moving a deal, snooze menus, slide-over panels, a collapsible sidebar, dark mode, and a layout that
works on a phone.

## Try it

The landing page has a **Try it with sample data** button. It opens a private demo account
with eight sample clients, so you can try everything without signing up.

## Run it locally

You need Node.js 22 (22.13 or later), 24 or 26; 24 is recommended.

```bash
npm install
cp .env.example .env.local     # optional: add ANTHROPIC_API_KEY to turn on the AI features
npm run dev                    # creates the local database, then starts http://localhost:3000
```

No database server is needed. Locally, data lives in a SQLite file at `data/leadline.db`.

## Environment variables

| Name | Needed | What it does |
| --- | --- | --- |
| `DATABASE_URL` | Production | `file:./data/leadline.db` locally (the default); a Turso URL (`libsql://…`) in production |
| `DATABASE_AUTH_TOKEN` | With Turso | Turso database token |
| `SESSION_SECRET` | Production | Signs the login cookie. At least 32 characters: `openssl rand -base64 32` |
| `ANTHROPIC_API_KEY` | For AI | Turns on the three AI features. Without it they show how to switch them on and the rest of the app works |
| `AI_MODEL` | No | Claude model for the AI features. Default `claude-opus-5-5`. `claude-haiku-5-5` is much cheaper and was used for the live tests: answers took 3–10 seconds and were specific and accurate |
| `AI_CALLS_PER_15_MIN` | No | Cap on AI calls per server instance per 15 minutes, default 300 |

## Deploy

See [docs/DEPLOY.md](docs/DEPLOY.md). The short version: create a free Turso database, import
the repo into Vercel, and set the first four variables above. Database tables are created by the build.

## Tests

```bash
npm test             # 58 unit tests: dates and time zones, money, pipeline and weekly revenue maths,
                     # the activity feed, validation, prompts, rate limits, sign-up races and the AI
                     # snapshot on a real database, and the Claude request and its error handling (stubbed network)
npm run test:e2e     # 26 browser tests (Playwright): every main flow on desktop, plus a phone check
npm run check        # type check + lint + unit tests + production build
```

The browser tests start their own server with a throwaway database and a built-in fake AI
(`LEADLINE_AI_MOCK=1`, which only works outside production), so they are free and repeatable.
First run: `npx playwright install chromium`.

What the browser tests cover: sign-up, login, logout and their error messages; protected pages
redirect to login; one user can't open another user's contact; adding contacts, notes, deals
and follow-ups; follow-ups appearing on Today, being ticked off, undone and snoozed; moving
deals with the menu and with drag and drop, with Undo; the New deal dialog; totals updating;
search, edit and delete; sample data; the command palette; dark mode; paste-an-email, Brief me
and email drafts; the streaming assistant (including asking from ⌘K) and its API refusing
signed-out or malformed requests; Focus mode end to end; no sideways scrolling on a phone;
and regressions for bugs found in review (a slow draft landing under the wrong client in Focus
mode, the chat after Stop, and images in AI answers).

## How it's built

| Part | Choice | Why |
| --- | --- | --- |
| App | Next.js 16 (App Router), React 19, TypeScript | One codebase for pages and server logic; Server Actions for every write |
| Database | SQLite via libSQL + Drizzle ORM | Zero setup locally; the same code runs against Turso in production |
| Auth | Email + password (bcrypt), signed HTTP-only cookie (JWT via `jose`) | No third-party auth needed for a small app |
| AI | Claude (`claude-opus-5-5`) through the official Anthropic SDK | Structured outputs, so answers come back as typed JSON validated with Zod |
| UI | shadcn/ui (Radix primitives, MIT) on Tailwind CSS 4, cmdk, Sonner, Recharts, next-themes, Manrope | The most widely used open-source React component kit: accessible primitives we own as source and restyled with Leadline's own tokens |
| Tests | Vitest, Playwright | |

```
src/
  app/
    page.tsx                 landing page and demo button
    (auth)/login, signup     auth pages
    (app)/today              the dashboard
    (app)/focus              focus mode
    (app)/pipeline           drag-and-drop board
    (app)/contacts           list, new, paste-an-email, and the contact page
    actions/                 server actions: auth.ts, crm.ts, ai.ts
    api/assistant            streaming "Ask Leadline" endpoint
    api/health               health check for uptime monitors
  components/
    ui/                      shadcn/ui components
    app-sidebar, app-header, command-menu, assistant-panel, follow-up-list, revenue-chart, …
  db/schema.ts               users, contacts, deals, notes, follow_ups
  lib/
    auth.ts, session.ts      current user and login cookie
    data.ts                  every database read, always scoped to the signed-in user
    ai.ts, ai-prompts.ts     Claude calls (structured and streaming), prompts and output schemas
    ai-guard.ts              per-user and per-instance AI limits
    activity.ts, dates.ts, money.ts, pipeline.ts, validation.ts
drizzle/                     SQL migrations
e2e/, tests/                 browser tests and unit tests
```

### Decisions worth knowing

- **Every query is scoped to the signed-in user.** Reads go through `lib/data.ts` and every
  write in `actions/` checks ownership, so guessing another record's id returns "not found".
- **Money is stored in minor units** (cents) as integers, so totals never drift from float rounding.
- **Follow-up dates are calendar days in the user's time zone**, captured at sign-up. "Due today"
  means today where the user is, not where the server is.
- **AI never writes to the database by itself.** Pasted-email results go to a review form, and a
  suggested follow-up is only saved when the user clicks it.
- **The assistant only knows what's in your CRM.** Each question sends a bounded snapshot (up to the
  150 most recently edited or noted clients, each with up to 25 deals, 25 open follow-ups and its
  6 latest notes, cut between clients at 60,000 characters, so a very full account shows fewer
  clients) and the conversation so far;
  it's told to say so when the data doesn't answer the question rather than guess.
- **Text from notes is passed to the model as data.** It's wrapped in tags, angle brackets are
  escaped so a note can't close a tag, and the prompt says to treat instructions inside as text.
- **AI requests use Claude's server-side fallback,** so if one model declines a request, another
  model retries it inside the same call. The stop reason is checked before the JSON is parsed, so
  a refusal, a cut-off answer and a network failure each get their own plain message.
- **Abuse limits.** Per 15 minutes and per server instance: 30 AI calls per user and 300 in
  total; 10 sign-ups and 5 demo accounts per IP (100 and 50 in total); 10 login attempts per
  email and IP, and 50 per email. The AI caps are a spend brake, not a fairness system. Pages
  also send anti-framing and no-sniff security headers, and only load images from the app itself;
  the assistant's answers never render images or links, so text planted in a note can't make it
  fetch a URL or offer one to click.

## Known limits

- Rate limits are kept in memory, so they're per server instance, not global. Per-IP limits
  trust `X-Forwarded-For`, which Vercel sets itself; on hosts that pass the client's value
  through, only the per-email and total limits hold. On a public deployment, also set a monthly
  spend limit on the Anthropic key.
- Sessions are signed cookies with no server-side list: logging out clears the cookie, but a
  copied cookie stays valid until it expires (14 days) unless the account is deleted.
- The time zone comes from the browser at sign-up, and there's no settings page to change it yet.
- The login limit of 50 attempts per email means someone who knows a user's email can lock them
  out for 15 minutes. That's the usual trade-off for capping password guessing. Likewise, the
  total caps on sign-ups and demo accounts can be used up by one determined script, which pauses
  new sign-ups for up to 15 minutes rather than letting it create accounts without limit.
- There's no password reset by email, no team sharing, and no import from other CRMs.
- Demo accounts are kept until deleted; a scheduled clean-up would be the next thing to add for
  a public deployment.
