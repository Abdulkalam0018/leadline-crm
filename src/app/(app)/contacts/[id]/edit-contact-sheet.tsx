"use client";

import { PencilIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { ContactForm } from "@/components/contact-form";
import { ConfirmButton } from "@/components/confirm-button";
import { deleteContact } from "@/app/actions/crm";
import type { Contact } from "@/db/schema";

export function EditContactSheet({ contact }: { contact: Contact }) {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline" size="sm">
          <PencilIcon /> Edit details
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>Edit {contact.name}</SheetTitle>
          <SheetDescription>Changes are saved when you click Save changes.</SheetDescription>
        </SheetHeader>
        <div className="px-4">
          <ContactForm contact={contact} />
          <form action={deleteContact} className="mt-8 border-t pt-5">
            <input type="hidden" name="contactId" value={contact.id} />
            <p className="mb-2 text-sm text-muted-foreground">Deleting removes their deals, notes and follow-ups too.</p>
            <ConfirmButton
              variant="destructive"
              message={`Delete ${contact.name} and all their deals, notes and follow-ups? This can't be undone.`}
            >
              Delete contact
            </ConfirmButton>
          </form>
        </div>
      </SheetContent>
    </Sheet>
  );
}
