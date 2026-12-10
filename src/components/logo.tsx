import Link from "next/link";
import { cn } from "@/lib/utils";

export function LogoMark({ className, light = false }: { className?: string; light?: boolean }) {
  return (
    <svg viewBox="0 0 22 22" aria-hidden="true" className={cn("size-5", className)}>
      <rect x="1" y="14" width="5" height="7" rx="1.5" fill={light ? "#5C6270" : "#9AA4B5"} />
      <rect x="8.5" y="8" width="5" height="13" rx="1.5" fill="#1F9D6B" />
      <rect x="16" y="2" width="5" height="19" rx="1.5" fill={light ? "#FFFFFF" : "currentColor"} />
    </svg>
  );
}

export function Logo({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-2 text-lg font-extrabold tracking-tight", className)}>
      <LogoMark />
      Leadline
    </Link>
  );
}
