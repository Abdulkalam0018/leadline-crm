"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";

type AppState = {
  commandOpen: boolean;
  setCommandOpen: (open: boolean) => void;
  assistantOpen: boolean;
  setAssistantOpen: (open: boolean) => void;
  /** Opens the assistant and sends this question straight away. */
  askAssistant: (question: string) => void;
  pendingQuestion: string | null;
  takePendingQuestion: () => string | null;
};

const Ctx = createContext<AppState | null>(null);

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const [commandOpen, setCommandOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [pendingQuestion, setPendingQuestion] = useState<string | null>(null);

  const askAssistant = useCallback((question: string) => {
    setPendingQuestion(question);
    setCommandOpen(false);
    setAssistantOpen(true);
  }, []);

  const takePendingQuestion = useCallback(() => {
    const q = pendingQuestion;
    if (q) setPendingQuestion(null);
    return q;
  }, [pendingQuestion]);

  const value = useMemo(
    () => ({ commandOpen, setCommandOpen, assistantOpen, setAssistantOpen, askAssistant, pendingQuestion, takePendingQuestion }),
    [commandOpen, assistantOpen, askAssistant, pendingQuestion, takePendingQuestion],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAppState(): AppState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAppState must be used inside AppStateProvider");
  return v;
}
