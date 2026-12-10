import "server-only";
import { db, schema } from "@/db";

type NewUser = typeof schema.users.$inferInsert;

/**
 * Inserts a user unless the email is taken. Returns false for a taken email, including when two
 * sign-ups for the same address race: the unique index decides, with no error to interpret.
 */
export async function createUserIfNew(values: NewUser): Promise<boolean> {
  const rows = await db
    .insert(schema.users)
    .values(values)
    .onConflictDoNothing({ target: schema.users.email })
    .returning({ id: schema.users.id });
  return rows.length === 1;
}
