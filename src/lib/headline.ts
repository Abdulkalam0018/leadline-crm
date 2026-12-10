// Builds the sentence at the top of the Today page from live numbers.

const WORDS = ["No one", "One person", "Two people", "Three people", "Four people", "Five people",
  "Six people", "Seven people", "Eight people", "Nine people", "Ten people"];

export function peopleWaiting(count: number): string {
  const subject = count <= 10 ? WORDS[count] : `${count} people`;
  if (count === 0) return "No one is waiting on you today.";
  return `${subject} ${count === 1 ? "is" : "are"} waiting on you.`;
}

export function moneyLine(openCount: number, openValue: string): string {
  if (openCount === 0) return "No open deals yet.";
  return `${openValue} is in play across ${openCount} open ${openCount === 1 ? "deal" : "deals"}.`;
}
