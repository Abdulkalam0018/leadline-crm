export const CURRENCIES = ["USD", "EUR", "GBP", "INR"] as const;
export type Currency = (typeof CURRENCIES)[number];

const LOCALE: Record<Currency, string> = {
  USD: "en-US",
  EUR: "en-IE",
  GBP: "en-GB",
  INR: "en-IN",
};

function localeFor(currency: string): string {
  return LOCALE[currency as Currency] ?? "en-US";
}

/** Formats minor units (cents, paise) as money, without decimals for whole amounts. */
export function formatMoney(minor: number, currency: string): string {
  const major = minor / 100;
  return new Intl.NumberFormat(localeFor(currency), {
    style: "currency",
    currency,
    maximumFractionDigits: Number.isInteger(major) ? 0 : 2,
  }).format(major);
}

/** Short form for headlines, e.g. $12.5K. */
export function formatMoneyCompact(minor: number, currency: string): string {
  return new Intl.NumberFormat(localeFor(currency), {
    style: "currency",
    currency,
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(minor / 100);
}

/**
 * Parses what a person types into a money field ("12,500", "12500.50", "$1,200")
 * into minor units. Returns null for anything that is not a non-negative amount.
 */
export function parseMoneyToMinor(input: string): number | null {
  if (input.trim() === "") return 0;
  // Allow a leading currency symbol and thousands separators, nothing else.
  const cleaned = input.replace(/[\s,]/g, "").replace(/^[$€£₹]/, "");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const [whole, frac = ""] = cleaned.split(".");
  const minor = Number(whole) * 100 + Number(frac.padEnd(2, "0"));
  if (!Number.isSafeInteger(minor) || minor > 1_000_000_000_00) return null;
  return minor;
}
