// Pure helpers for /pricing. No imports, so `node --test` can load this file directly.

export type ValueKind = "yes" | "no" | "pill" | "text";

/** true → tick, false → dash, "Preview"/"Samples" → pill, any other text → plain text. */
export function valueKind(value: boolean | string): ValueKind {
  if (value === true) return "yes";
  if (value === false) return "no";
  return value === "Preview" || value === "Samples" ? "pill" : "text";
}

/** The exam the picker starts on: the one the visitor last chose, if it is sold; otherwise the first product. */
export const pickerDefault = (chosen: string | null | undefined, sold: readonly string[]) =>
  chosen && sold.includes(chosen) ? chosen : sold[0];

export const priceInWords = (amount: number) => `${amount} ${amount === 1 ? "dollar" : "dollars"}`;

/** The full-access button's accessible name. It starts with the visible label, so voice control ("click Add to cart") works. */
export const cartLabel = (name: string, amount: number, isInCart: boolean) =>
  isInCart ? `In your cart: ${name}. Open cart.` : `Add to cart: ${name} full access, ${priceInWords(amount)}`;

/** The page states one price everywhere; it fails the build if the products stop agreeing. */
export function onePrice(products: readonly { price: number; currency: string }[]) {
  const [first] = products;
  if (!first || products.some(({ price, currency }) => price !== first.price || currency !== first.currency)) {
    throw new Error("Pricing: every exam must have the same price and currency (one price everywhere).");
  }
  return { price: first.price, currency: first.currency };
}

/** "2027-12-21" → "21 Dec 2027". */
export const formatDay = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));
