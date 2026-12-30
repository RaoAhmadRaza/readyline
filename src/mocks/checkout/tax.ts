// SAMPLE DATA. The payment company works out the real tax once it is chosen: don't ship these rates.
import type { Country } from "@/components/checkout/types";

type SampleTax = Country & { taxName: string; percent: number };

const SAMPLE_TAXES: SampleTax[] = [
  { code: "DE", name: "Germany", taxName: "VAT", percent: 19 },
  { code: "PK", name: "Pakistan", taxName: "Tax", percent: 0 },
  { code: "AE", name: "United Arab Emirates", taxName: "VAT", percent: 5 },
  { code: "GB", name: "United Kingdom", taxName: "VAT", percent: 20 },
  { code: "US", name: "United States", taxName: "Tax", percent: 0 },
];

export const COUNTRIES: Country[] = SAMPLE_TAXES.map(({ code, name }) => ({ code, name }));
export const countryName = (code: string) => COUNTRIES.find((country) => country.code === code)?.name ?? null;

/** "VAT 5%" and its cents, or null for a country that isn't on the list. */
export function taxFor(country: string, cents: number) {
  const tax = SAMPLE_TAXES.find(({ code }) => code === country);
  return tax ? { name: tax.percent ? `${tax.taxName} ${tax.percent}%` : tax.taxName, cents: Math.round((cents * tax.percent) / 100) } : null;
}
