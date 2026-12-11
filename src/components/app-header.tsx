"use client";

import Link from "next/link";
import { ClipboardPasteIcon, SearchIcon, NotebookPenIcon } from "lucide-react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { usePathname } from "next/navigation";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { useAppState } from "@/components/app-state";
import { useGoShortcuts } from "@/components/command-menu";

export function AppHeader({ isDemo }: { isDemo: boolean }) {
  const { setCommandOpen, setAssistantOpen } = useAppState();
  useGoShortcuts();
  const path = usePathname();
  const context =
    path === "/contacts/capture"
      ? "Lead capture"
      : path.startsWith("/contacts")
        ? "Contacts"
        : path === "/focus"
          ? "Focus mode"
          : path === "/pipeline"
            ? "Pipeline"
            : "Today";
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-2 border-b bg-background px-4 lg:px-8">
      <SidebarTrigger className="-ml-1" />
      <Separator orientation="vertical" className="mx-1 h-5 self-center!" />
      <span className="mr-auto hidden items-center gap-2 text-xs text-muted-foreground lg:flex">
        Workspace <span aria-hidden="true">/</span> <strong className="font-medium text-foreground">{context}</strong>
      </span>
      <button
        type="button"
        aria-label="Search clients or run a command"
        onClick={() => setCommandOpen(true)}
        className="flex h-8 w-full max-w-60 min-w-0 items-center gap-2 rounded-lg border bg-card px-3 text-sm text-muted-foreground transition-colors hover:border-foreground/20"
      >
        <SearchIcon className="size-4" />
        <span className="flex-1 truncate text-left">Search workspace…</span>
        <Kbd className="hidden sm:inline-flex">⌘K</Kbd>
      </button>
      <div className="flex shrink-0 items-center gap-2">
        {isDemo && (
          <span className="hidden rounded-full bg-due-soft px-2.5 py-1 text-xs font-semibold text-due md:inline">
            Demo data
          </span>
        )}
        <Button variant="outline" size="sm" asChild className="hidden sm:inline-flex">
          <Link href="/contacts/capture">
            <ClipboardPasteIcon /> Paste an email
          </Link>
        </Button>
        <Button variant="brand" size="sm" onClick={() => setAssistantOpen(true)} aria-label="Ask AI">
          <NotebookPenIcon /> <span className="hidden sm:inline">Ask Leadline</span>
        </Button>
      </div>
    </header>
  );
}
