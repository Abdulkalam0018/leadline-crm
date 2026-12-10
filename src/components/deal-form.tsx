"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { PlusIcon } from "lucide-react";
import { createDeal } from "@/app/actions/crm";
import { STAGES } from "@/db/schema";
import { STAGE_INFO } from "@/lib/pipeline";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Field, FormMessage, SubmitButton, selectClass } from "./form-bits";

/** New deal form. Pass `contactId` to lock it to one contact, or `contacts` to pick one. */
export function NewDealForm({
  contacts,
  contactId,
  onDone,
}: {
  contacts?: { id: string; name: string }[];
  contactId?: string;
  onDone?: () => void;
}) {
  const [state, action] = useActionState(createDeal, undefined);
  const formRef = useRef<HTMLFormElement>(null);
  const e = state?.errors ?? {};
  const v = state?.values ?? {};

  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  });
  useEffect(() => {
    if (state?.ok) {
      formRef.current?.reset();
      toast.success(state.message ?? "Deal added.");
      onDoneRef.current?.();
    }
  }, [state]);

  return (
    <form ref={formRef} action={action} className="grid gap-3 sm:grid-cols-2" noValidate>
      {contactId ? (
        <input type="hidden" name="contactId" value={contactId} />
      ) : (
        <div className="grid gap-1.5 sm:col-span-2">
          <Label htmlFor="deal-contact">Contact</Label>
          <select
            id="deal-contact"
            name="contactId"
            className={selectClass}
            defaultValue={v.contactId ?? ""}
            aria-invalid={e.contactId ? true : undefined}
          >
            <option value="" disabled>
              Choose a contact
            </option>
            {contacts?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          {e.contactId && <p className="text-xs font-medium text-destructive">{e.contactId}</p>}
        </div>
      )}
      <Field label="What's the work?" name="title" required placeholder="Website redesign" error={e.title} defaultValue={v.title} />
      <Field label="Value" name="value" inputMode="decimal" placeholder="2500" error={e.value} defaultValue={v.value} />
      <div className="grid gap-1.5">
        <Label htmlFor={`deal-stage-${contactId ?? "any"}`}>Stage</Label>
        <select id={`deal-stage-${contactId ?? "any"}`} name="stage" className={selectClass} defaultValue={v.stage ?? "lead"}>
          {STAGES.map((s) => (
            <option key={s} value={s}>
              {STAGE_INFO[s].label}
            </option>
          ))}
        </select>
      </div>
      <div className="flex items-end gap-3 sm:col-span-2">
        <SubmitButton pendingText="Adding…">Add deal</SubmitButton>
        <FormMessage message={state?.ok ? state.message : undefined} error={!state?.ok ? state?.message : undefined} />
      </div>
    </form>
  );
}

export function NewDealDialog({ contacts }: { contacts: { id: string; name: string }[] }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <PlusIcon /> New deal
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New deal</DialogTitle>
          <DialogDescription>It starts in the column you pick and can be dragged later.</DialogDescription>
        </DialogHeader>
        <NewDealForm contacts={contacts} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
