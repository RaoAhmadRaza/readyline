/**
 * Everything in this file is a placeholder until launch: prices, badges, the "what's inside" claims,
 * and the vote options with their percentages. Edit it here and the shop, the cart and /api/vote follow.
 */
type Inside = { icon: "layers" | "doc" | "book" | "check" | "code" | "chat" | "cal"; label: string; tip: string };

export type Product = {
  slug: string;
  cloud: string;
  filter: "commerce" | "sales";
  name: string;
  meta: string;
  badge: { text: string; tone: "tangerine" | "chartreuse" };
  cover: "b2c" | "agentforce";
  inside: Inside[];
  price: number;
  currency: string;
  access: string;
};

const inside = (special: Inside): Inside[] => [
  { icon: "layers", label: "400 original questions", tip: "Written and checked twice by certified B2C developers." },
  { icon: "doc", label: "3 full mocks", tip: "60 unseen questions each, 105 minutes, no pause." },
  { icon: "book", label: "Section study\u00a0guide", tip: "One page per exam section, linked from every miss." },
  { icon: "check", label: "Ready verdict", tip: "Four public rules decide when you're ready." },
  special,
  { icon: "cal", label: "1·3·7 reviews", tip: "Misses come back after 1, 3 and 7 days." },
];

export const products: Product[] = [
  {
    slug: "b2c-commerce-developer",
    cloud: "COMMERCE CLOUD",
    filter: "commerce",
    name: "B2C Commerce Developer",
    meta: "60 q · 105 min · pass 65%",
    badge: { text: "Most popular", tone: "tangerine" },
    cover: "b2c",
    inside: inside({ icon: "code", label: "Code reading", tip: "SFRA, ISML and controller snippets, exam-style." }),
    price: 24,
    currency: "USD",
    access: "12 months",
  },
  {
    slug: "agentforce-sales-consultant",
    cloud: "SALES CLOUD",
    filter: "sales",
    name: "Agentforce Sales Consultant",
    meta: "60 q · 105 min · pass 73%",
    badge: { text: "New", tone: "chartreuse" },
    cover: "agentforce",
    inside: inside({ icon: "chat", label: "Scenario practice", tip: "Real-world sales scenarios, every option explained." }),
    price: 24,
    currency: "USD",
    access: "12 months",
  },
];

export const voteOptions = [
  { id: "pd", label: "Platform Developer", pct: 12 },
  { id: "adm", label: "Platform Administrator", pct: 9 },
  { id: "b2ca", label: "B2C Commerce Architect", pct: 7 },
];

export type VoteOption = (typeof voteOptions)[number];

export const formatPrice = (amount: number, currency: string) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 0 }).format(amount);
