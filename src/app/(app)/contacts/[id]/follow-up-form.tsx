"use client";

import { useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { addFollowUp } from "@/app/actions/crm";
import { Field, FormMessage, SubmitButton } from "@/components/form-bits";

export function FollowUpForm({ contactId, defaultDue }: { contactId: string; defaultDue: string }) {
  const [state, action] = useActionState(addFollowUp, undefined);
  const ref = useRef<HTMLFormElement>(null);
  const e = state?.errors ?? {};
  useEffect(() => {
    if (state?.ok) {
      ref.current?.reset();
      toast.success(state.message ?? "Follow-up scheduled.");
    }
  }, [state]);

  return (
    <form ref={ref} action={action} className="grid gap-3 sm:grid-cols-[1fr_10rem]" noValidate>
      <input type="hidden" name="contactId" value={contactId} />
      <Field label="Next step" name="title" required placeholder="Send the proposal" error={e.title} defaultValue={state?.ok ? "" : state?.values?.title} />
      <Field label="Due on" name="dueOn" type="date" required error={e.dueOn} defaultValue={state?.ok ? defaultDue : (state?.values?.dueOn ?? defaultDue)} />
      <div className="flex items-center gap-3 sm:col-span-2">
        <SubmitButton size="sm" pendingText="Scheduling…">
          Schedule follow-up
        </SubmitButton>
        <FormMessage message={state?.ok ? state.message : undefined} error={!state?.ok ? state?.message : undefined} />
      </div>
    </form>
  );
}
