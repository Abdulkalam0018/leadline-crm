export type ChatTurn = { role: "user" | "assistant"; content: string };

export const MAX_TURNS = 20;
export const MAX_QUESTION_CHARS = 4000;
/** Answers longer than this are shortened in what is sent back; the screen keeps them whole. */
export const MAX_SENT_ANSWER_CHARS = 12000;

/**
 * Turns the conversation on screen into what is sent to the server:
 * - drops empty answers (Stop before the first word) and any question that was never answered,
 *   so the model doesn't answer an abandoned question together with the new one;
 * - shortens very long answers;
 * - keeps the last 20 turns and always starts with a question.
 */
export function cleanHistory(turns: ChatTurn[]): ChatTurn[] {
  const nonEmpty = turns.filter((t) => t.content.trim().length > 0);
  const answered = nonEmpty.filter((t, i) => !(t.role === "user" && nonEmpty[i + 1]?.role === "user"));
  const kept = answered
    .map((t) =>
      t.role === "assistant" && t.content.length > MAX_SENT_ANSWER_CHARS
        ? { ...t, content: `${t.content.slice(0, MAX_SENT_ANSWER_CHARS)}…` }
        : t,
    )
    .slice(-MAX_TURNS);
  while (kept.length > 0 && kept[0].role !== "user") kept.shift();
  return kept;
}
