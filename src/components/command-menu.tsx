"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  ClipboardPasteIcon,
  KanbanSquareIcon,
  MoonIcon,
  SparklesIcon,
  SunriseIcon,
  TargetIcon,
  UserPlusIcon,
  UsersIcon,
} from "lucide-react";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command";
import { ContactAvatar } from "@/components/contact-avatar";
import { useAppState } from "@/components/app-state";

export function CommandMenu({
  contacts,
  deals,
}: {
  deals: { id: string; title: string; contactId: string; contactName: string }[];
  contacts: { id: string; name: string; company: string | null }[];
}) {
  const router = useRouter();
  const { commandOpen, setCommandOpen, askAssistant } = useAppState();
  const { resolvedTheme, setTheme } = useTheme();
  const [query, setQuery] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen(!commandOpen);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [commandOpen, setCommandOpen]);

  function go(href: string) {
    setCommandOpen(false);
    setQuery("");
    router.push(href);
  }

  return (
    <CommandDialog
      open={commandOpen}
      onOpenChange={(o) => {
        setCommandOpen(o);
        if (!o) setQuery("");
      }}
      title="Search and commands"
      description="Jump to a client, run an action, or ask the AI"
    >
      <Command className="**:data-[slot=command-input-wrapper]:h-auto">
        <CommandInput
          placeholder="Search clients, run a command, or ask a question…"
          value={query}
          onValueChange={setQuery}
        />
        <CommandList>
          <CommandEmpty>No matches.</CommandEmpty>
          {query.trim().length > 2 && (
            <CommandGroup heading="Ask AI">
              <CommandItem
                value={`ask ${query}`}
                onSelect={() => {
                  askAssistant(query.trim());
                  setQuery("");
                }}
              >
                <SparklesIcon className="text-brand" />
                Ask Leadline: “{query.trim()}”
              </CommandItem>
            </CommandGroup>
          )}
          <CommandGroup heading="Actions">
            <CommandItem onSelect={() => go("/contacts/capture")}>
              <ClipboardPasteIcon />
              Paste an email to create a contact
            </CommandItem>
            <CommandItem onSelect={() => go("/contacts/new")}>
              <UserPlusIcon />
              Add a contact
            </CommandItem>
            <CommandItem onSelect={() => go("/focus")}>
              <TargetIcon />
              Work through my follow-ups
            </CommandItem>
            <CommandItem
              onSelect={() => {
                setCommandOpen(false);
                askAssistant("Who should I follow up with first today, and why?");
              }}
            >
              <SparklesIcon className="text-brand" />
              Ask: who should I follow up with first?
            </CommandItem>
            <CommandItem
              onSelect={() => {
                setTheme(resolvedTheme === "dark" ? "light" : "dark");
                setCommandOpen(false);
              }}
            >
              <MoonIcon />
              Toggle dark mode
            </CommandItem>
          </CommandGroup>
          <CommandSeparator />
          <CommandGroup heading="Go to">
            <CommandItem onSelect={() => go("/today")}>
              <SunriseIcon />
              Today
              <CommandShortcut>G T</CommandShortcut>
            </CommandItem>
            <CommandItem onSelect={() => go("/focus")}>
              <TargetIcon />
              Focus mode
              <CommandShortcut>G F</CommandShortcut>
            </CommandItem>
            <CommandItem onSelect={() => go("/pipeline")}>
              <KanbanSquareIcon />
              Pipeline
              <CommandShortcut>G P</CommandShortcut>
            </CommandItem>
            <CommandItem onSelect={() => go("/contacts")}>
              <UsersIcon />
              Contacts
              <CommandShortcut>G C</CommandShortcut>
            </CommandItem>
          </CommandGroup>
          {contacts.length > 0 && (
            <>
              <CommandSeparator />
              <CommandGroup heading="Clients">
                {contacts.map((c) => (
                  <CommandItem
                    key={c.id}
                    value={`${c.name} ${c.company ?? ""} ${c.id}`}
                    onSelect={() => go(`/contacts/${c.id}`)}
                  >
                    <ContactAvatar name={c.name} className="size-6 text-[10px]" />
                    <span>{c.name}</span>
                    {c.company && <span className="text-muted-foreground">{c.company}</span>}
                  </CommandItem>
                ))}
              </CommandGroup>
            </>
          )}
          {query.trim() && (
            <CommandGroup heading="Deals">
              {deals.map((d) => (
                <CommandItem
                  key={d.id}
                  value={`deal ${d.title} ${d.contactName} ${d.id}`}
                  onSelect={() => go(`/contacts/${d.contactId}#deals-h`)}
                >
                  <KanbanSquareIcon />
                  {d.title}
                  <span className="ml-auto text-xs text-muted-foreground">{d.contactName}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}
        </CommandList>
      </Command>
    </CommandDialog>
  );
}

/** "G then T/P/C" navigation, like many pro tools. Ignored while typing in a field. */
export function useGoShortcuts() {
  const router = useRouter();
  useEffect(() => {
    let armed = false;
    let timer: ReturnType<typeof setTimeout>;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (
        t.isContentEditable ||
        ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName) ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey
      )
        return;
      const k = e.key.toLowerCase();
      if (armed) {
        armed = false;
        const to =
          k === "t" ? "/today" : k === "p" ? "/pipeline" : k === "c" ? "/contacts" : k === "f" ? "/focus" : null;
        if (to) router.push(to);
        return;
      }
      if (k === "g") {
        armed = true;
        clearTimeout(timer);
        timer = setTimeout(() => (armed = false), 1000);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);
}
