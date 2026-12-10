"use client";

import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** A submit button that asks before a destructive action. Small text link by default. */
export function ConfirmButton({
  children,
  message,
  label,
  variant,
}: {
  children: React.ReactNode;
  message: string;
  label?: string;
  variant?: "destructive";
}) {
  const { pending } = useFormStatus();
  const onClick = (e: React.MouseEvent) => {
    if (!window.confirm(message)) e.preventDefault();
  };
  if (variant === "destructive") {
    return (
      <Button type="submit" variant="destructive" disabled={pending} aria-label={label} onClick={onClick}>
        {pending ? "Deleting…" : children}
      </Button>
    );
  }
  return (
    <button
      type="submit"
      disabled={pending}
      aria-label={label}
      onClick={onClick}
      className={cn("text-xs font-semibold text-destructive/80 hover:text-destructive hover:underline")}
    >
      {pending ? "Deleting…" : children}
    </button>
  );
}
