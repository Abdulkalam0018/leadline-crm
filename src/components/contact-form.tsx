"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import { createContact, updateContact } from "@/app/actions/crm";
import { Field, FormMessage, SubmitButton } from "./form-bits";

type ContactValues = {
  id?: string;
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  company?: string | null;
  role?: string | null;
};

export function ContactForm({ contact }: { contact?: ContactValues }) {
  const editing = Boolean(contact?.id);
  const [state, action] = useActionState(editing ? updateContact : createContact, undefined);
  const e = state?.errors ?? {};
  const v = { ...contact, ...(state?.values ?? {}) };

  useEffect(() => {
    if (state?.ok && state.message) toast.success(state.message);
  }, [state]);

  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2" noValidate>
      {editing && <input type="hidden" name="contactId" value={contact!.id} />}
      <Field label="Name" name="name" required error={e.name} defaultValue={v.name} autoComplete="off" />
      <Field label="Email" name="email" type="email" error={e.email} defaultValue={v.email} autoComplete="off" />
      <Field label="Company" name="company" error={e.company} defaultValue={v.company} />
      <Field label="Role" name="role" error={e.role} defaultValue={v.role} placeholder="Head of Marketing" />
      <Field label="Phone" name="phone" type="tel" error={e.phone} defaultValue={v.phone} />
      <div className="flex items-center gap-3 sm:col-span-2">
        <SubmitButton>{editing ? "Save changes" : "Add contact"}</SubmitButton>
        <FormMessage message={state?.ok ? state.message : undefined} error={!state?.ok ? state?.message : undefined} />
      </div>
    </form>
  );
}
