import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

const id = () =>
  text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());

const createdAt = () =>
  integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`);

export const STAGES = ["lead", "qualified", "proposal", "won", "lost"] as const;
export type Stage = (typeof STAGES)[number];

export const users = sqliteTable("users", {
  id: id(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  currency: text("currency").notNull().default("USD"),
  timeZone: text("time_zone").notNull().default("UTC"),
  isDemo: integer("is_demo", { mode: "boolean" }).notNull().default(false),
  createdAt: createdAt(),
});

export const contacts = sqliteTable(
  "contacts",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    email: text("email"),
    phone: text("phone"),
    company: text("company"),
    role: text("role"),
    createdAt: createdAt(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
  },
  (t) => [index("contacts_user_idx").on(t.userId), index("contacts_user_name_idx").on(t.userId, t.name), index("contacts_user_updated_idx").on(t.userId, t.updatedAt)],
);

export const deals = sqliteTable(
  "deals",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    contactId: text("contact_id")
      .notNull()
      .references(() => contacts.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    // Money is stored in minor units (cents, paise) to avoid float rounding.
    valueMinor: integer("value_minor").notNull().default(0),
    stage: text("stage", { enum: STAGES }).notNull().default("lead"),
    createdAt: createdAt(),
    stageChangedAt: integer("stage_changed_at", { mode: "timestamp_ms" })
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
  },
  (t) => [
    index("deals_user_idx").on(t.userId),
    index("deals_contact_idx").on(t.contactId),
    index("deals_user_stage_changed_idx").on(t.userId, t.stageChangedAt),
  ],
);

export const notes = sqliteTable(
  "notes",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    contactId: text("contact_id")
      .notNull()
      .references(() => contacts.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("notes_contact_idx").on(t.contactId), index("notes_user_created_idx").on(t.userId, t.createdAt)],
);

export const followUps = sqliteTable(
  "follow_ups",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    contactId: text("contact_id")
      .notNull()
      .references(() => contacts.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    // Calendar date in the user's own time zone, YYYY-MM-DD.
    dueOn: text("due_on").notNull(),
    doneAt: integer("done_at", { mode: "timestamp_ms" }),
    createdAt: createdAt(),
  },
  (t) => [
    index("follow_ups_user_idx").on(t.userId),
    index("follow_ups_contact_idx").on(t.contactId),
    index("follow_ups_user_done_due_idx").on(t.userId, t.doneAt, t.dueOn, t.createdAt),
  ],
);

export type User = typeof users.$inferSelect;
export type Contact = typeof contacts.$inferSelect;
export type Deal = typeof deals.$inferSelect;
export type Note = typeof notes.$inferSelect;
export type FollowUp = typeof followUps.$inferSelect;
