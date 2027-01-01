// Pure helpers for /pricing. No imports, so `node --test` can load this file directly.

export type ValueKind = "yes" | "no" | "pill" | "text";

/** true → tick, false → dash, "Preview"/"Samples" → pill, any other text → plain text. */
export function valueKind(value: boolean | string): ValueKind {
  if (value === true) return "yes";
  if (value === false) return "no";
  return value === "Preview" || value === "Samples" ? "pill" : "text";
}

type Priced = { price: number; currency: string };

/** "$24" when every exam costs the same, else "From $19". Each exam has its own price: the cart adds them up. */
export function priceOfOne(products: readonly Priced[], format: (amount: number, currency: string) => string) {
  const [cheapest] = products.toSorted((a, b) => a.price - b.price);
  const isSame = products.every(({ price }) => price === cheapest.price);
  return `${isSame ? "" : "From "}${format(cheapest.price, cheapest.currency)}`;
}

/** "2027-12-21" → "21 Dec 2027". */
export const formatDay = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));
