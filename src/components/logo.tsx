import Link from "next/link";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={cn("size-8", className)}>
      <rect width="32" height="32" rx="9" fill="currentColor" />
      <g stroke="var(--brand-foreground)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 9v13h14M13 9v9h10M17 9v5h6" />
      </g>
    </svg>
  );
}

export function Logo({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link href={href} className={cn("wordmark inline-flex w-fit items-center gap-2.5 text-brand", className)}>
      <LogoMark />
      Leadline
    </Link>
  );
}
