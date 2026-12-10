import { requireUser } from "@/lib/auth";
import { aiConfigured } from "@/lib/ai";
import { listContactIndex, listOpenFollowUps } from "@/lib/data";
import { todayIn } from "@/lib/dates";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { AppHeader } from "@/components/app-header";
import { AppStateProvider } from "@/components/app-state";
import { CommandMenu } from "@/components/command-menu";
import { AssistantPanel } from "@/components/assistant-panel";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const today = todayIn(user.timeZone);
  const [followUps, contactIndex] = await Promise.all([listOpenFollowUps(user.id), listContactIndex(user.id)]);
  const dueCount = followUps.filter((f) => f.dueOn <= today).length;

  return (
    <AppStateProvider>
      <SidebarProvider>
        <AppSidebar user={{ name: user.name, email: user.email, isDemo: user.isDemo }} dueCount={dueCount} />
        <SidebarInset className="min-w-0">
          <AppHeader isDemo={user.isDemo} />
          <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">{children}</main>
        </SidebarInset>
      </SidebarProvider>
      <CommandMenu contacts={contactIndex} />
      <AssistantPanel enabled={aiConfigured()} firstName={user.name.split(" ")[0]} />
    </AppStateProvider>
  );
}
