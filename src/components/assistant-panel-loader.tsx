"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { useAppState } from "@/components/app-state";

const AssistantPanel = dynamic(() => import("@/components/assistant-panel").then((mod) => mod.AssistantPanel), {
  loading: () => <div role="status" className="fixed right-4 bottom-4 z-50 rounded-lg border bg-card px-4 py-3 text-sm shadow-lg">Opening assistant…</div>,
});

export function AssistantPanelLoader(props: { enabled: boolean; contacts: { id: string; name: string }[] }) {
  const { assistantOpen } = useAppState();
  const [opened, setOpened] = useState(false);
  useEffect(() => {
    // Keep the panel mounted after first use so closing it does not lose the conversation.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- retain the panel after its first opening
    if (assistantOpen) setOpened(true);
  }, [assistantOpen]);
  return assistantOpen || opened ? <AssistantPanel {...props} /> : null;
}
