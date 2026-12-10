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
  SearchIcon,
  SparklesIcon,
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
import { Kbd } from "@/components/ui/kbd";
import { LogoMark } from "@/components/logo";
import { ContactAvatar } from "@/components/contact-avatar";
import { useAppState } from "@/components/app-state";
import { logOut } from "@/app/actions/auth";

export function AppSidebar({
  user,
  dueCount,
}: {
  user: { name: string; email: string; isDemo: boolean };
  dueCount: number;
}) {
  const pathname = usePathname();
  const { setCommandOpen, setAssistantOpen } = useAppState();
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
              <Link href="/today" className="font-extrabold">
                <span className="grid size-8 place-items-center rounded-lg bg-sidebar-accent">
                  <LogoMark light />
                </span>
                <span className="text-base text-white">Leadline</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={() => setCommandOpen(true)}
              tooltip="Search (⌘K)"
              className="bg-sidebar-accent/60 text-sidebar-foreground/80"
            >
              <SearchIcon />
              <span className="flex-1">Search or jump to…</span>
              <Kbd className="border-sidebar-border bg-transparent text-sidebar-foreground/70">⌘K</Kbd>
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
                    ? pathname === "/contacts" || (/^\/contacts\/[0-9a-f-]{36}/.test(pathname))
                    : pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton asChild isActive={active} tooltip={item.label}>
                      <Link href={item.href} aria-current={active ? "page" : undefined}>
                        <item.icon />
                        <span>{item.label}</span>
                      </Link>
                    </SidebarMenuButton>
                    {item.badge ? (
                      <SidebarMenuBadge className="rounded-full bg-late text-white peer-data-[active=true]/menu-button:text-white">
                        {item.badge}
                      </SidebarMenuBadge>
                    ) : null}
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        <SidebarGroup>
          <SidebarGroupLabel>AI</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton onClick={() => setAssistantOpen(true)} tooltip="Ask Leadline">
                  <SparklesIcon className="text-brand" />
                  <span>Ask Leadline</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton size="lg" aria-label="Account menu">
                  <ContactAvatar name={user.name} className="size-8 rounded-lg" />
                  <span className="grid flex-1 text-left leading-tight">
                    <span className="truncate font-semibold text-white">{user.name}</span>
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
