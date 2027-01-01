// /pricing: one source for the cards, the phone table and the FAQ (FAQPage data uses the same text).
// The price itself lives in products.ts. Copy is from docs/screens/11-pricing.md.

export type FeatureValue = boolean | string;
export type PlanId = "guest" | "free" | "full";

export const plans = [
  { id: "guest", name: "Guest", note: "no sign-up" },
  { id: "free", name: "Free account", note: "email sign-in · no card" },
  { id: "full", name: "Full access", note: "12 months for each exam · no renewal · tax shown before you pay" },
] as const satisfies readonly { id: PlanId; name: string; note: string }[];

export const features: ({ label: string } & Record<PlanId, FeatureValue>)[] = [
  { label: "Question 1 and the 10-question check", guest: true, free: true, full: true },
  { label: "Points at risk", guest: true, free: true, full: true },
  { label: "Study guide", guest: true, free: true, full: true },
  { label: "Dated study plan", guest: "Preview", free: true, full: true },
  { label: "Practice questions", guest: false, free: "10 a day, from a smaller set", full: "All (400 original)" },
  { label: "Missed questions back after 1, 3, 7 days", guest: false, free: true, full: true },
  { label: "Code reading (B2C)", guest: false, free: "Samples", full: "All" },
  { label: "Full timed mocks", guest: false, free: "Preview", full: "3" },
  { label: "Ready / not yet verdict", guest: false, free: "Preview", full: true },
];

/** The three lines each card keeps on phones, where the full list moves to the "Compare all" table. */
export const keyLines: Record<PlanId, string[]> = {
  full: ["All 400 original questions", "3 full timed mocks", "The ready verdict"],
  free: ["Dated study plan", "10 practice questions a day", "Missed questions come back"],
  guest: ["Question 1 and the check", "Points at risk", "Study guide"],
};

export const priceFaq = [
  {
    q: "Do I pay for each exam?",
    a: "Yes. Each exam has its own price. Add the ones you want to your cart and pay their total once. You can add another exam later.",
  },
  { q: "Is there a subscription?", a: "No. You pay once for an exam and have it for 12 months. Then it simply ends. Nothing renews." },
  {
    q: "Why not lifetime access?",
    a: "Exams change. We'd rather promise 12 months of up-to-date questions than lifetime of stale ones.",
  },
  { q: "Do you guarantee a pass?", a: "No. We tell you when you're ready, and give a refund under the rule above." },
  { q: "Can I try before paying?", a: "Yes: question 1, the check, the guide and a free account cost nothing." },
  { q: "Why is tax added?", a: "Some countries charge tax on digital products. You see the total before paying." },
];

/** $24 is the landing page's price; the spec suggests $19–29. Flip to true once confirmed. */
export const PRICE_CONFIRMED = false;

export const PRICING_SEO = {
  title: "Pricing: pay once per exam, 12 months, no renewal | Readyline",
  description:
    "Start free. Pay once per exam for 12 months of full mocks, all practice questions and the ready verdict. No subscription, no renewal.",
};
