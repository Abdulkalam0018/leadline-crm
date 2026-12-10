import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { ContactForm } from "@/components/contact-form";

export const metadata: Metadata = { title: "Add contact" };

export default function NewContactPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <Link href="/contacts" className="inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground">
        <ArrowLeftIcon className="size-4" /> Back to contacts
      </Link>
      <div>
        <h1 className="text-3xl font-extrabold">Add a contact</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Only the name is required. Have an email from them?{" "}
          <Link href="/contacts/capture" className="font-semibold text-brand hover:underline">
            Paste it instead
          </Link>{" "}
          and the details are filled in for you.
        </p>
      </div>
      <Card>
        <CardContent>
          <ContactForm />
        </CardContent>
      </Card>
    </div>
  );
}
