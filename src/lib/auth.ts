import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { readSessionUserId } from "./session";

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  currency: string;
  timeZone: string;
  isDemo: boolean;
};

// The data access layer: every page and action gets the user from here, and
// every query below is scoped by that user's id.
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const userId = await readSessionUserId();
  if (!userId) return null;
  const user = await db.query.users.findFirst({ where: eq(schema.users.id, userId) });
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    currency: user.currency,
    timeZone: user.timeZone,
    isDemo: user.isDemo,
  };
});

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}
