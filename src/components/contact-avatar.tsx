import { cn } from "@/lib/utils";

// Stable colour per name, so a client keeps the same avatar everywhere.
const COLORS = ["#e6cebf", "#e5d6ba", "#d9d6e1", "#d4dece", "#ccd9da", "#e3ccd0", "#d9debe", "#e3d2bd"];

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

function colorFor(name: string): string {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return COLORS[h % COLORS.length];
}

export function ContactAvatar({ name, className }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("inline-grid size-8 shrink-0 place-items-center rounded-full text-xs font-semibold text-[#3a4037]", className)}
      style={{ background: colorFor(name) }}
    >
      {initials(name)}
    </span>
  );
}
