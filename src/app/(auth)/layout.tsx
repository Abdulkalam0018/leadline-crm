import { redirect } from "next/navigation";
import { SparklesIcon } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { Logo } from "@/components/logo";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  if (await getCurrentUser()) redirect("/today");
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Logo />
        <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">{children}</main>
      </div>
      <aside className="relative hidden overflow-hidden bg-[#14161B] p-12 text-[#ECEEF2] lg:flex lg:flex-col lg:justify-end">
        <div aria-hidden="true" className="absolute -top-32 -right-24 size-[28rem] rounded-full bg-brand/30 blur-3xl" />
        <div aria-hidden="true" className="absolute bottom-10 -left-24 size-72 rounded-full bg-stage-qualified/25 blur-3xl" />
        <div className="relative max-w-md space-y-4">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-bold">
            <SparklesIcon className="size-3.5 text-brand" /> Ask Leadline
          </p>
          <p className="self-end rounded-2xl rounded-br-md bg-white px-4 py-2.5 text-sm text-[#14161B]">Which deals have gone quiet?</p>
          <p className="rounded-2xl rounded-bl-md bg-white/10 px-4 py-3 text-sm leading-relaxed">
            <b>Two.</b> Priya Raman hasn&rsquo;t replied to proposal v2 ($6,800) in four days, and Aisha Bello has been silent since the
            meetup. A short check-in to each would restart both.
          </p>
          <p className="pt-6 text-2xl font-extrabold leading-snug">Your clients, deals and notes, with an assistant that has read all of them.</p>
        </div>
      </aside>
    </div>
  );
}
