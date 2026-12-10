"use client";

import { useActionState } from "react";
import { signUp } from "@/app/actions/auth";
import { Field, FormMessage, SubmitButton, selectClass } from "@/components/form-bits";
import { Label } from "@/components/ui/label";
import { TimeZoneInput } from "@/components/time-zone-input";
import { CURRENCIES } from "@/lib/money";

export function SignUpForm() {
  const [state, action] = useActionState(signUp, undefined);
  const e = state?.errors ?? {};
  const v = state?.values ?? {};
  return (
    <form action={action} className="mt-8 space-y-4" noValidate>
      <FormMessage error={e.form} />
      <Field label="Your name" name="name" required autoComplete="name" error={e.name} defaultValue={v.name} />
      <Field label="Email" name="email" type="email" required autoComplete="email" error={e.email} defaultValue={v.email} />
      <Field
        label="Password"
        name="password"
        type="password"
        required
        autoComplete="new-password"
        placeholder="At least 8 characters"
        error={e.password}
      />
      <div className="grid gap-1.5">
        <Label htmlFor="f-currency">Currency for deal values</Label>
        <select id="f-currency" name="currency" className={selectClass} defaultValue={v.currency ?? "USD"}>
          {CURRENCIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>
      <TimeZoneInput />
      <SubmitButton size="lg" className="h-10 w-full" pendingText="Creating account…">
        Create account
      </SubmitButton>
    </form>
  );
}
