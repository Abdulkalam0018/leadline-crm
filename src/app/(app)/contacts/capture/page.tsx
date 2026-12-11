import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { aiConfigured } from "@/lib/ai";
import { CaptureFlow } from "./capture-flow";

export const metadata: Metadata = { title: "Paste an email" };

export default async function CapturePage() {
  const user = await requireUser();
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Link href="/contacts" className="inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground">
        <ArrowLeftIcon className="size-4" /> Back to contacts
      </Link>
      <div>
        <h1 className="max-w-2xl text-4xl">Turn a conversation into an opportunity.</h1>
        <p className="mt-3 max-w-xl text-muted-foreground">Paste an email, message, or signature. Leadline will organize the details for you.</p>
      </div>
      <CaptureFlow enabled={aiConfigured()} currency={user.currency} />
    </div>
  );
}
