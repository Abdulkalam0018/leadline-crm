import { requireUser } from "@/lib/auth";
import { aiConfigured } from "@/lib/ai";
import { listContactIndex, listDealsWithContacts, listOpenFollowUps } from "@/lib/data";
import { todayIn } from "@/lib/dates";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { AppHeader } from "@/components/app-header";
import { AppStateProvider } from "@/components/app-state";
import { CommandMenu } from "@/components/command-menu";
import { AssistantPanelLoader } from "@/components/assistant-panel-loader";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const today = todayIn(user.timeZone);
  const [followUps, contactIndex, deals] = await Promise.all([
    listOpenFollowUps(user.id),
    listContactIndex(user.id),
    listDealsWithContacts(user.id),
  ]);
  const dueCount = followUps.filter((f) => f.dueOn <= today).length;

  return (
    <AppStateProvider>
      <SidebarProvider>
        <AppSidebar
          hasContacts={contactIndex.length > 0}
          user={{ name: user.name, email: user.email, isDemo: user.isDemo }}
          dueCount={dueCount}
        />
        <SidebarInset className="min-w-0 bg-transparent">
          <AppHeader isDemo={user.isDemo} />
          <main className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 xl:px-10 xl:py-8">{children}</main>
        </SidebarInset>
      </SidebarProvider>
      <CommandMenu
        contacts={contactIndex}
        deals={deals.map(({ id, title, contactId, contactName }) => ({ id, title, contactId, contactName }))}
      />
      <AssistantPanelLoader enabled={aiConfigured()} contacts={contactIndex} />
    </AppStateProvider>
  );
}
