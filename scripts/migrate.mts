// Applies the SQL migrations in ./drizzle to DATABASE_URL.
// Runs before `npm run dev` and `npm start`, and on its own via `npm run db:migrate`.
import { config } from "dotenv";
import { mkdirSync } from "node:fs";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";

config({ path: ".env.local" });
config();

const url = process.env.DATABASE_URL ?? "file:./data/leadline.db";
if (url.startsWith("file:")) {
  const path = url.slice("file:".length);
  const dir = path.includes("/") ? path.slice(0, path.lastIndexOf("/")) : ".";
  mkdirSync(dir, { recursive: true });
}

const client = createClient({ url, authToken: process.env.DATABASE_AUTH_TOKEN || undefined });
await migrate(drizzle(client), { migrationsFolder: "./drizzle" });
client.close();
console.log(`Database ready (${url.startsWith("file:") ? url : "remote libSQL"})`);
