"use client";

import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import { Checkbox } from "@/components/ui/checkbox";
import { setFollowUpDone } from "@/app/actions/crm";

export function FollowUpCheck({ id, done, title }: { id: string; done: boolean; title: string }) {
  const [optimisticDone, setOptimisticDone] = useOptimistic(done);
  const [, startTransition] = useTransition();

  return (
    <Checkbox
      checked={optimisticDone}
      className="size-[18px]"
      aria-label={optimisticDone ? `Mark “${title}” as not done` : `Mark “${title}” as done`}
      onCheckedChange={(v) => {
        const next = v === true;
        startTransition(async () => {
          setOptimisticDone(next);
          const res = await setFollowUpDone(id, next);
          if (!res.ok) toast.error("Couldn't update that follow-up.");
          else if (next) toast.success("Follow-up done", { description: title });
        });
      }}
    />
  );
}
