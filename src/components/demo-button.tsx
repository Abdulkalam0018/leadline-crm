import { ArrowUpRightIcon } from "lucide-react";
import { startDemo } from "@/app/actions/auth";
import { TimeZoneInput } from "./time-zone-input";
import { SubmitButton } from "./form-bits";

export function DemoButton({ children, compact = false }: { children: React.ReactNode; compact?: boolean }) {
  return (
    <form action={startDemo}>
      <TimeZoneInput />
      <SubmitButton size={compact ? "sm" : "lg"} className={compact ? "px-4" : "px-5"} pendingText="Opening demo…">
        {children}
        <ArrowUpRightIcon />
      </SubmitButton>
    </form>
  );
}
