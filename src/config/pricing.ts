/**
 * What one payment buys. The terms page prints these.
 * ponytail: src/data/pricing.ts and products.ts still write "12 months" as text; read from here when they are next touched.
 */
export const PRICING = {
  accessMonths: 12,
  /** The terms promise nothing renews; the legal build fails if this turns true. */
  renews: false,
} as const;
