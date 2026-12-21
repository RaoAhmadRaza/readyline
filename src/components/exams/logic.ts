// Pure helpers for /exams. No value imports, so node:test can load this file directly.

export type ExamCardSection = { name: string; weight: number };

export type ExamCard = {
  slug: string;
  cloud: string;
  shortName: string;
  /** "60 q · 105 min · pass 65%" */
  facts: string;
  factsCheckedAt: string;
  /** Every section with its official weight; the card shows the top three. */
  sections: ExamCardSection[];
  status: "active" | "coming-soon";
  cover: "b2c" | "agentforce";
  /** Only when real. Coming-soon cards show no date otherwise. */
  launchDate?: string;
};

export const topSections = (sections: ExamCardSection[], count = 3) =>
  [...sections].sort((a, b) => b.weight - a.weight).slice(0, count);

/** Active exams first; otherwise the order of the data file (the sort is stable). */
export const cardOrder = (cards: ExamCard[]) =>
  [...cards].sort((a, b) => Number(a.status !== "active") - Number(b.status !== "active"));

/** ItemList JSON-LD of the active exam pages. No ratings, no prices. */
export const itemListJsonLd = (cards: ExamCard[], siteUrl: string) => ({
  "@context": "https://schema.org",
  "@type": "ItemList",
  itemListElement: cards
    .filter((card) => card.status === "active")
    .map((card, i) => ({ "@type": "ListItem", position: i + 1, name: card.shortName, url: `${siteUrl}/exams/${card.slug}` })),
});
