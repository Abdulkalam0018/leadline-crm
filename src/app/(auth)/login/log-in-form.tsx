"use client";

import { useActionState } from "react";
import { logIn } from "@/app/actions/auth";
import { Field, FormMessage, SubmitButton } from "@/components/form-bits";

export function LogInForm() {
  const [state, action] = useActionState(logIn, undefined);
  const e = state?.errors ?? {};
  return (
    <form action={action} className="mt-8 space-y-4" noValidate>
      <FormMessage error={e.form} />
      <Field label="Email" name="email" type="email" required autoComplete="email" error={e.email} defaultValue={state?.values?.email} />
      <Field label="Password" name="password" type="password" required autoComplete="current-password" error={e.password} />
      <SubmitButton size="lg" className="h-10 w-full" pendingText="Logging in…">
        Log in
      </SubmitButton>
    </form>
  );
}
