import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { Logo } from "@/components/logo";
import { DemoButton } from "@/components/demo-button";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  if (await getCurrentUser()) redirect("/today");
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_.85fr]">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Logo />
        <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">{children}
          <div className="mt-6 border-t pt-5"><DemoButton compact>Explore the demo</DemoButton></div>
        </main>
      </div>
      <aside className="auth-plate hidden lg:flex">
        <div><p className="editorial text-[clamp(2.5rem,3.5vw,4rem)]">Good relationships.<br /><em>Great follow-through.</em></p>
        <p className="mt-5 max-w-sm text-sm leading-relaxed">A private workspace for your clients, conversations and next steps.</p></div>
      </aside>
    </div>
  );
}
