"use server";

import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import { createSession, destroySession } from "@/lib/session";
import { fieldErrors, formToObject, logInSchema, signUpSchema, type FieldErrors } from "@/lib/validation";
import { seedSampleData } from "@/lib/sample-data";
import { todayIn } from "@/lib/dates";
import { allowAttempt, clearAttempts } from "@/lib/rate-limit";
import { clientIp } from "@/lib/client-ip";
import { createUserIfNew } from "@/lib/users";

export type AuthState = { errors?: FieldErrors; values?: Record<string, string> } | undefined;

// Compared against when the email is unknown, so both paths take the same time.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 10);
// Demo accounts are only reachable through the session cookie made when they start. They all
// share one hash of a random value that is never stored, so starting a demo costs no hashing.
const DEMO_HASH = bcrypt.hashSync(crypto.randomUUID(), 10);

// Per-IP limits per 15 minutes. Tests raise them because every test account comes from one IP.
const SIGNUPS_PER_IP = Number(process.env.SIGNUPS_PER_IP_PER_15_MIN) || 10;
const DEMOS_PER_IP = Number(process.env.DEMOS_PER_IP_PER_15_MIN) || 5;

function safeTimeZone(tz: string | undefined): string {
  if (!tz) return "UTC";
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
    return tz;
  } catch {
    return "UTC";
  }
}

export async function signUp(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const raw = formToObject(formData);
  const parsed = signUpSchema.safeParse(raw);
  const values = { name: raw.name ?? "", email: raw.email ?? "", currency: raw.currency ?? "USD" };
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values };

  const { name, email, password, currency } = parsed.data;
  if (!allowAttempt(`signup:${await clientIp()}`, SIGNUPS_PER_IP)) {
    return { errors: { form: "Too many sign-ups from this network. Try again in 15 minutes." }, values };
  }
  if (!allowAttempt("signup:all", SIGNUPS_PER_IP * 10)) {
    return { errors: { form: "Sign-ups are busy right now. Try again within 15 minutes." }, values };
  }
  const existing = await db.query.users.findFirst({ where: eq(schema.users.email, email) });
  if (existing) {
    return { errors: { email: "An account with this email already exists. Log in instead." }, values };
  }

  const id = crypto.randomUUID();
  const created = await createUserIfNew({
    id,
    name,
    email,
    currency,
    timeZone: safeTimeZone(parsed.data.timeZone),
    passwordHash: await bcrypt.hash(password, 10),
  });
  if (!created) {
    return { errors: { email: "An account with this email already exists. Log in instead." }, values };
  }
  await createSession(id);
  redirect("/today");
}

export async function logIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const raw = formToObject(formData);
  const parsed = logInSchema.safeParse(raw);
  const values = { email: raw.email ?? "" };
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values };

  const { email, password } = parsed.data;
  // Two buckets: 10 per email and IP, and 50 per email from anywhere. The second still caps
  // guessing when a host passes through a client-supplied X-Forwarded-For.
  const loginKey = `login:${email}:${await clientIp()}`;
  if (!allowAttempt(loginKey) || !allowAttempt(`login-email:${email}`, 50)) {
    return {
      errors: { form: "Too many attempts for this email. Wait 15 minutes and try again." },
      values,
    };
  }

  const user = await db.query.users.findFirst({ where: eq(schema.users.email, email) });
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) {
    return { errors: { form: "That email and password don't match an account." }, values };
  }

  clearAttempts(loginKey);
  await createSession(user.id);
  redirect("/today");
}

export async function logOut() {
  await destroySession();
  redirect("/");
}

export async function startDemo(formData: FormData) {
  if (!(formData instanceof FormData)) redirect("/");
  if (!allowAttempt(`demo:${await clientIp()}`, DEMOS_PER_IP)) redirect("/?demo=limit");
  if (!allowAttempt("demo:all", DEMOS_PER_IP * 10)) redirect("/?demo=busy");
  const timeZone = safeTimeZone(String(formData.get("timeZone") ?? "UTC"));
  const id = crypto.randomUUID();
  await db.insert(schema.users).values({
    id,
    name: "Sam Demo",
    email: `demo-${id}@demo.leadline.invalid`,
    currency: "USD",
    timeZone,
    isDemo: true,
    passwordHash: DEMO_HASH,
  });
  await seedSampleData(id, todayIn(timeZone));
  await createSession(id);
  redirect("/today");
}
