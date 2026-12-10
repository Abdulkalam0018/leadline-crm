"use client";

import Link from "next/link";
import { ClipboardPasteIcon, SearchIcon, SparklesIcon } from "lucide-react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { useAppState } from "@/components/app-state";
import { useGoShortcuts } from "@/components/command-menu";

export function AppHeader({ isDemo }: { isDemo: boolean }) {
  const { setCommandOpen, setAssistantOpen } = useAppState();
  useGoShortcuts();
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b bg-background/85 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <SidebarTrigger className="-ml-1" />
      <Separator orientation="vertical" className="mx-1 h-5" />
      <button
        type="button"
        onClick={() => setCommandOpen(true)}
        className="flex h-8 w-full max-w-sm min-w-0 items-center gap-2 rounded-lg border bg-card px-3 text-sm text-muted-foreground transition-colors hover:border-foreground/20"
      >
        <SearchIcon className="size-4" />
        <span className="flex-1 truncate text-left">Search clients or run a command…</span>
        <Kbd className="hidden sm:inline-flex">⌘K</Kbd>
      </button>
      <div className="ml-auto flex shrink-0 items-center gap-2">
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
          <SparklesIcon /> <span className="hidden sm:inline">Ask AI</span>
        </Button>
      </div>
    </header>
  );
}
