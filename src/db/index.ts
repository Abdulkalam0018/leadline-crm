import "server-only";
import { createClient, type Client } from "@libsql/client";
import { drizzle, type LibSQLDatabase } from "drizzle-orm/libsql";
import * as schema from "./schema";

type DB = LibSQLDatabase<typeof schema>;

// Reuse one client across hot reloads in development.
const globalForDb = globalThis as unknown as { __leadlineDb?: DB; __leadlineClient?: Client };

function makeDb(): DB {
  const url = process.env.DATABASE_URL ?? "file:./data/leadline.db";
  if (process.env.VERCEL && url.startsWith("file:")) {
    // Vercel's file system is read-only and wiped between requests.
    throw new Error("Set DATABASE_URL to a Turso (libsql://) database when deploying to Vercel.");
  }
  const client = createClient({
    url,
    authToken: process.env.DATABASE_AUTH_TOKEN || undefined,
  });
  globalForDb.__leadlineClient = client;
  return drizzle(client, { schema });
}

export const db: DB = globalForDb.__leadlineDb ?? makeDb();
if (process.env.NODE_ENV !== "production") globalForDb.__leadlineDb = db;

export { schema };
