/** The FAQ: what the section shows, what it searches and what search engines read. */

// The address and the reply time must match src/config/support.ts (tests/contact.test.mjs fails if they drift);
// written out here because this file has no imports, so node --test can load it. The refund rule below is still a
// placeholder until it is confirmed.
export const SUPPORT_EMAIL = "support@readyline.example";
export const SUPPORT_TEXT = "Still stuck? Email us. We reply within one working day.";

/** The rest wait behind "Show 4 more". */
export const VISIBLE_COUNT = 4;

export type FaqItem = {
  q: string;
  a: string;
  /** The words of the answer that get the marker. */
  key: string;
  link: { label: string; href: string };
};

export const faq: readonly FaqItem[] = [
  {
    q: "Is this official?",
    a: "No. We’re independent and write from the official exam guide.",
    key: "independent",
    link: { label: "How we make questions", href: "#trust" },
  },
  {
    q: "Are these real exam questions?",
    a: "No. Every question is original, and we never use remembered exam content.",
    key: "original",
    link: { label: "See the corrections log", href: "#trust" },
  },
  {
    q: "How do you decide I’m ready?",
    a: "Four public rules, the same for everyone. You see which ones you’ve met.",
    key: "Four public rules",
    link: { label: "See the four rules", href: "#rules" },
  },
  {
    q: "What if it’s not for me?",
    a: "Refund within 14 days if you started fewer than two mocks.",
    key: "14 days",
    link: { label: "Read the refund rule", href: "/refunds" },
  },
  {
    q: "What do I get for free?",
    a: "Question 1, the 10-question check, points at risk, the section guide and 10 practice questions a day.",
    key: "10 practice questions a day",
    link: { label: "Try question 1", href: "#explained" },
  },
  {
    q: "Do I need a Salesforce org?",
    a: "No. Code reading and drills run here. They don’t run a real Commerce site, and we say so.",
    key: "No",
    link: { label: "See code reading", href: "#code-reading" },
  },
  {
    q: "Does it work on my phone?",
    a: "Yes, practice is built phone-first. For full mocks we suggest a computer, like the real exam.",
    key: "phone-first",
    link: { label: "See the mock", href: "#full-mock" },
  },
  {
    q: "Can my company pay?",
    a: "Yes. Every receipt includes company details for expense claims.",
    key: "company details",
    link: { label: "See guides", href: "#guides" },
  },
];

export const splitAnswer = ({ a, key }: FaqItem) => {
  const at = a.indexOf(key);
  return { before: a.slice(0, at), key, after: a.slice(at + key.length) };
};

/** FAQPage data for search engines. Built from the same text as the cards, so the two cannot differ. */
export const faqJsonLd = () =>
  JSON.stringify({
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
  }).replace(/</g, "\\u003c");
