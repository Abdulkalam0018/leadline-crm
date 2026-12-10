"use client";

import { useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { addNote } from "@/app/actions/crm";
import { Textarea } from "@/components/ui/textarea";
import { FormMessage, SubmitButton } from "@/components/form-bits";

export function NoteForm({ contactId }: { contactId: string }) {
  const [state, action] = useActionState(addNote, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) {
      ref.current?.reset();
      toast.success("Note saved");
    }
  }, [state]);

  return (
    <form ref={ref} action={action} className="space-y-2" noValidate>
      <input type="hidden" name="contactId" value={contactId} />
      <label htmlFor="note-body" className="sr-only">
        New note
      </label>
      <Textarea
        id="note-body"
        name="body"
        rows={3}
        className="bg-card"
        placeholder="What did you talk about? What did they ask for?"
        defaultValue={state?.ok ? "" : state?.values?.body}
        aria-invalid={state?.errors?.body ? true : undefined}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) ref.current?.requestSubmit();
        }}
      />
      {state?.errors?.body && <p className="text-xs font-medium text-destructive">{state.errors.body}</p>}
      <FormMessage error={state?.message} />
      <div className="flex items-center gap-3">
        <SubmitButton size="sm" pendingText="Saving…">
          Save note
        </SubmitButton>
        <span className="text-xs text-muted-foreground">⌘ Enter to save</span>
      </div>
    </form>
  );
}
