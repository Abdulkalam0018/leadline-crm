"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import {
  ChevronsUpDownIcon,
  ClipboardPasteIcon,
  KanbanSquareIcon,
  LogOutIcon,
  MoonIcon,
  BookOpenIcon,
  NotebookPenIcon,
  SunIcon,
  SunriseIcon,
  TargetIcon,
  UsersIcon,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useSidebar } from "@/components/ui/sidebar";
import { LogoMark } from "@/components/logo";
import { ContactAvatar } from "@/components/contact-avatar";
import { useAppState } from "@/components/app-state";
import { logOut } from "@/app/actions/auth";
import { BackgroundMotionToggle } from "@/components/ambient-network-background";

export function AppSidebar({
  user,
  dueCount,
  hasContacts,
}: {
  user: { name: string; email: string; isDemo: boolean };
  dueCount: number;
  hasContacts: boolean;
}) {
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();
  const { setAssistantOpen } = useAppState();
  const { resolvedTheme, setTheme } = useTheme();

  const nav = [
    { href: "/today", label: "Today", icon: SunriseIcon, badge: dueCount },
    { href: "/focus", label: "Focus mode", icon: TargetIcon },
    { href: "/pipeline", label: "Pipeline", icon: KanbanSquareIcon },
    { href: "/contacts", label: "Contacts", icon: UsersIcon },
    { href: "/contacts/capture", label: "Paste an email", icon: ClipboardPasteIcon },
  ];

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <Link href="/today" onClick={() => setOpenMobile(false)} className="font-extrabold">
                <span className="grid size-8 shrink-0 place-items-center text-brand [&>svg]:size-8">
                  <LogoMark />
                </span>
                <span className="wordmark">Leadline</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Workspace</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {nav.map((item) => {
                const active =
                  item.href === "/contacts"
                    ? pathname === "/contacts" || /^\/contacts\/[0-9a-f-]{36}/.test(pathname)
                    : pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton asChild isActive={active} tooltip={item.label}>
                      <Link
                        href={item.href}
                        onClick={() => setOpenMobile(false)}
                        aria-current={active ? "page" : undefined}
                      >
                        <item.icon />
                        <span>{item.label}</span>
                      </Link>
                    </SidebarMenuButton>
                    {item.badge ? (
                      <SidebarMenuBadge className="rounded-full bg-card text-brand">{item.badge}</SidebarMenuBadge>
                    ) : null}
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        <SidebarGroup>
          <SidebarGroupLabel>Intelligence</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  onClick={() => {
                    setOpenMobile(false);
                    setAssistantOpen(true);
                  }}
                  tooltip="Ask Leadline"
                >
                  <NotebookPenIcon />
                  <span>Ask Leadline</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
            {hasContacts && (
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild tooltip="Revenue overview">
                    <Link href="/today#revenue" onClick={() => setOpenMobile(false)}>
                      <BookOpenIcon />
                      Revenue overview
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            )}
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem><BackgroundMotionToggle /></SidebarMenuItem>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton size="lg" aria-label="Account menu">
                  <ContactAvatar name={user.name} className="size-8 rounded-lg" />
                  <span className="grid flex-1 text-left leading-tight">
                    <span className="truncate font-semibold text-foreground">{user.name}</span>
                    <span className="truncate text-xs">{user.isDemo ? "Demo account" : user.email}</span>
                  </span>
                  <ChevronsUpDownIcon className="ml-auto" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent side="top" align="start" className="w-56">
                <DropdownMenuLabel className="truncate">{user.isDemo ? "Demo account" : user.email}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}>
                  {resolvedTheme === "dark" ? <SunIcon /> : <MoonIcon />}
                  {resolvedTheme === "dark" ? "Light mode" : "Dark mode"}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => void logOut()}>
                  <LogOutIcon />
                  Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
