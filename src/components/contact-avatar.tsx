import { cn } from "@/lib/utils";

// Stable colour per name, so a client keeps the same avatar everywhere.
const COLORS = ["#D2483B", "#E39B2D", "#7A5AF8", "#1F9D6B", "#3B6FE0", "#C2417F", "#0E8C9B", "#8A6D3B"];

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
      className={cn("inline-grid size-8 shrink-0 place-items-center rounded-full text-xs font-bold text-white", className)}
      style={{ background: colorFor(name) }}
    >
      {initials(name)}
    </span>
  );
}
