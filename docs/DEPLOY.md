# Deploying Leadline

This guide uses **Vercel** (hosting) and **Turso** (database). Both have free tiers that are
enough for this app, and it takes about 15 minutes.

## 1. Put the code on GitHub

From the project folder (skip `git init` if it's already a git repository):

```bash
git init
git add .
git commit -m "Leadline: CRM for freelancers"
gh repo create leadline-crm --public --source . --push     # or create the repo on github.com and push
```

## 2. Create the database (Turso)

1. Sign up at <https://turso.tech> and install the CLI: `brew install tursodatabase/tap/turso`
   (macOS) or see their docs for Windows/Linux. Then `turso auth login`.
2. Create a database and get its URL and a token:

   ```bash
   turso db create leadline
   turso db show leadline --url          # libsql://leadline-<you>.turso.io
   turso db tokens create leadline       # a long token
   ```

## 3. Deploy on Vercel

1. Sign in at <https://vercel.com> with GitHub and click **Add New → Project**. Import the repo.
2. Under **Environment Variables**, add:

   | Name | Value |
   | --- | --- |
   | `DATABASE_URL` | the `libsql://…` URL from step 2 |
   | `DATABASE_AUTH_TOKEN` | the token from step 2 |
   | `SESSION_SECRET` | output of `openssl rand -base64 32` |
   | `ANTHROPIC_API_KEY` | your key from <https://console.anthropic.com> (for the AI features) |

3. Click **Deploy**. The build runs `npm run db:migrate` first, which creates the tables in Turso.
   Preview deployments build too, so if the database variables apply to every environment, a
   preview build migrates the same database. That's fine with one database; give the Preview
   environment its own Turso database if you want them kept apart.
4. In the Anthropic Console, set a **monthly spend limit** on the key. The app caps AI calls per
   user and per server, but the console limit is the one that covers everything.
5. Open the URL Vercel gives you, click **Try it with sample data**, and check:
   - Today shows the headline and follow-ups
   - Pipeline: move a deal between columns, reload, and it stays
   - A contact page: **Brief me** returns a summary
   - Contacts → **Paste an email** → **Use an example email** → **Fill in the details**

   If an AI button says the key was rejected, check `ANTHROPIC_API_KEY` in Vercel and redeploy.

## Other hosts

Any Node.js host works (Render, Railway, Fly.io, a VPS). Run `npm run build` then `npm start`
(which also runs migrations). You can keep using Turso, or use the SQLite file
(`DATABASE_URL=file:./data/leadline.db`) as long as the `data/` folder is on a persistent disk.

The per-IP rate limits read the client IP from `X-Forwarded-For`. Vercel sets that header
itself; on other hosts, check that the proxy in front of the app replaces it rather than passing
on what the client sent.

## Updating the schema later

Change `src/db/schema.ts`, run `npm run db:generate` to write a new SQL migration into `drizzle/`,
commit it, and deploy. The build applies it.
