import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeftIcon, SparklesIcon } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { aiConfigured } from "@/lib/ai";
import { CaptureFlow } from "./capture-flow";

export const metadata: Metadata = { title: "Paste an email" };

export default async function CapturePage() {
  const user = await requireUser();
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link href="/contacts" className="inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground">
        <ArrowLeftIcon className="size-4" /> Back to contacts
      </Link>
      <div>
        <p className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-2.5 py-1 text-xs font-bold text-brand">
          <SparklesIcon className="size-3.5" /> AI capture
        </p>
        <h1 className="mt-2 text-3xl font-extrabold">Paste an email</h1>
        <p className="mt-1 text-muted-foreground">
          Paste an email thread, meeting notes or a signature. AI pulls out the contact, a note, any deal and the
          next step. You check everything before it&rsquo;s saved.
        </p>
      </div>
      <CaptureFlow enabled={aiConfigured()} currency={user.currency} />
    </div>
  );
}
