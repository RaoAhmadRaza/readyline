// Pure: reads one guide section file (content/guide/<exam>/<section>.mdx) and computes what its page and the
// guide overview show. No imports, so `node --test` can load it directly.

export type TopicUpdate = { date: string; release: string };

export type SectionTopic = {
  id: string;
  title: string;
  status: "published" | "unwritten";
  updated: TopicUpdate | null;
  /** The quick check's id in the guide bank ("B2C-G014"); the key of its ✓/✗ on this device. */
  check: string | null;
  words: number;
};

export type SectionFile = {
  section: string;
  title: string;
  weightPct: number;
  approxQuestions: number;
  summary: string;
  status: "published" | "coming-soon";
  /** YYYY-MM-DD, or null for a section not written yet. */
  lastChecked: string | null;
  /** The release this section was last updated for ("Winter '27"), or null. */
  updatedFor: string | null;
  /** Breaks ties between sections of the same weight on the overview. */
  order: number;
  draft: boolean;
  /** Published topics only, in page order. */
  topics: SectionTopic[];
  /** The MDX after the frontmatter. */
  body: string;
  minutes: number;
};

export const WORDS_PER_MINUTE = 220;

/** The parts every published topic has, in this order. The H2 title is the seventh. */
export const TOPIC_PARTS = ["Idea", "WhenToUse", "MixUp", "WorkedExample|Scenario", "QuickCheck", "Sources"] as const;

/**
 * Each exam's sections in the official exam-guide order: the eyebrow's "SECTION n OF total" and previous/next.
 * The overview sorts by weight instead; this order is listed for confirmation in the Asset Request.
 */
export const SECTION_ORDER: Record<string, string[]> = {
  "b2c-commerce-developer": ["setup", "work-with-a-b2c-site", "data-management", "application-development"],
  "agentforce-sales-consultant": [
    "sales-lifecycle",
    "consulting-and-implementation-strategies",
    "practical-application",
    "data-management",
    "predictive-and-generative-ai",
  ],
};

function scalar(raw: string): string | number | boolean | null {
  const quoted = raw.trim();
  if (/^".*"$/.test(quoted)) return JSON.parse(quoted);
  if (/^'.*'$/.test(quoted)) return quoted.slice(1, -1).replaceAll("''", "'");
  // Comments only on plain values, so a "#" inside quotes stays text.
  const value = raw.replace(/\s+#.*$/, "").trim();
  if (value === "null" || value === "") return null;
  if (value === "true" || value === "false") return value === "true";
  if (/^-?\d+(\.\d+)?$/.test(value)) return Number(value);
  return value;
}

const attr = (tag: string, name: string) => new RegExp(`\\b${name}="([^"]*)"`).exec(tag)?.[1];

/** Words a reader reads: text and code, without the MDX tags around them. */
export const countWords = (text: string) =>
  text
    .replace(/<[^>]*>/g, " ")
    .replace(/[#*_`>[\]()-]/g, " ")
    .split(/\s+/)
    .filter((word) => /[\p{L}\p{N}]/u.test(word)).length;

/** Every <Topic> block: its opening tag and what is inside it. */
const topicBlocks = (body: string) => [...body.matchAll(/<Topic\b([^>]*)>([\s\S]*?)<\/Topic>/g)].map(([, tag, inner]) => ({ tag, inner }));

/** The parts a topic holds, in the order they appear. */
export function partsOf(inner: string): string[] {
  const names = TOPIC_PARTS.flatMap((part) => part.split("|"));
  return [...inner.matchAll(/<([A-Z]\w*)\b/g)]
    .map(([, name]) => name)
    .filter((name) => names.includes(name))
    .map((name) => TOPIC_PARTS.find((part) => part.split("|").includes(name))!);
}

/** Null when the topic has all six parts once, in order; otherwise what is wrong. */
export function lintTopic(inner: string): string | null {
  const found = partsOf(inner);
  const missing = TOPIC_PARTS.filter((part) => !found.includes(part));
  if (missing.length > 0) return `missing ${missing.map((part) => `<${part}>`).join(", ")}`;
  if (found.length !== TOPIC_PARTS.length) return "has a part more than once";
  if (found.some((part, i) => part !== TOPIC_PARTS[i])) return `parts out of order: ${found.join(", ")}`;
  return null;
}

function parseUpdated(tag: string, where: string): TopicUpdate | null {
  if (!/\bupdated=/.test(tag)) return null;
  const date = /date:\s*"(\d{4}-\d{2}-\d{2})"/.exec(tag)?.[1];
  const release = /release:\s*"([^"]+)"/.exec(tag)?.[1];
  if (!date || !release) throw new Error(`${where}: updated needs {{date:"YYYY-MM-DD", release:"…"}}`);
  return { date, release };
}

/** Throws with the file's name, so a broken file fails the build instead of showing a wrong page. */
export function parseSectionFile(raw: string, file: string): SectionFile {
  const match = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(raw.replace(/\r\n/g, "\n"));
  if (!match) throw new Error(`${file}: missing the --- frontmatter block`);
  const [, head, body] = match;
  const data: Record<string, unknown> = {};
  for (const line of head.split("\n")) {
    const pair = /^(\w+):(.*)$/.exec(line);
    if (pair) data[pair[1]] = scalar(pair[2]);
  }
  const need = <T extends "string" | "number">(key: string, type: T) => {
    if (typeof data[key] !== type) throw new Error(`${file}: "${key}" must be a ${type}`);
    return data[key] as T extends "string" ? string : number;
  };
  if (data.status !== "published" && data.status !== "coming-soon") throw new Error(`${file}: "status" must be published or coming-soon`);
  const lastChecked = data.lastChecked ?? null;
  if (lastChecked !== null && !(typeof lastChecked === "string" && /^\d{4}-\d{2}-\d{2}$/.test(lastChecked))) {
    throw new Error(`${file}: "lastChecked" must be YYYY-MM-DD or null`);
  }
  const updatedFor = data.updatedFor ?? null;
  if (updatedFor !== null && typeof updatedFor !== "string") throw new Error(`${file}: "updatedFor" must be text or null`);

  const all = topicBlocks(body).map(({ tag, inner }) => {
    const id = attr(tag, "id");
    const title = attr(tag, "title");
    if (!id || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) throw new Error(`${file}: every <Topic> needs a slug id (got "${id ?? ""}")`);
    if (!title) throw new Error(`${file}: topic "${id}" needs a title`);
    const status = attr(tag, "status") ?? "published";
    if (status !== "published" && status !== "unwritten") throw new Error(`${file}: topic "${id}" status must be published or unwritten`);
    const where = `${file}: topic "${id}"`;
    if (status === "published") {
      const problem = lintTopic(inner);
      if (problem) throw new Error(`${where} ${problem}`);
    }
    const check = /<QuickCheck\s+id="([^"]+)"/.exec(inner)?.[1] ?? null;
    return { id, title, status, updated: parseUpdated(tag, where), check, words: countWords(`${title} ${inner}`) } as SectionTopic;
  });
  if (new Set(all.map(({ id }) => id)).size !== all.length) throw new Error(`${file}: two topics share an id`);

  const topics = all.filter(({ status }) => status === "published");
  if (data.status === "published" && topics.length === 0) throw new Error(`${file}: a published section needs a published <Topic>`);
  const words = topics.reduce((sum, topic) => sum + topic.words, 0);
  return {
    section: need("section", "string"),
    title: need("title", "string"),
    weightPct: need("weightPct", "number"),
    approxQuestions: need("approxQuestions", "number"),
    summary: need("summary", "string"),
    status: data.status,
    lastChecked: lastChecked as string | null,
    updatedFor,
    order: need("order", "number"),
    draft: data.draft === true,
    topics,
    body,
    minutes: Math.max(1, Math.ceil(words / WORDS_PER_MINUTE)),
  };
}

export const formatDate = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));

/** "53% of the exam · ≈ 32 of 60 questions · 11 topics · ≈ 40 min read · checked 12 Dec 2026" */
export function factsLine(section: SectionFile, examQuestions: number) {
  const topics = section.topics.length;
  return [
    `${section.weightPct}% of the exam`,
    `≈ ${section.approxQuestions} of ${examQuestions} questions`,
    `${topics} ${topics === 1 ? "topic" : "topics"}`,
    `≈ ${section.minutes} min read`,
    section.lastChecked && `checked ${formatDate(section.lastChecked)}`,
  ]
    .filter(Boolean)
    .join(" · ");
}

export type Neighbour = { slug: string; title: string; weightPct: number; number: number };

/**
 * Position in the official order, and the published sections before and after it. Both wrap around, so the
 * last section's "next" is the first. Null neighbours when this is the only published section.
 */
export function placeOf(exam: string, slug: string, published: Pick<SectionFile, "section" | "title" | "weightPct">[]) {
  const order = SECTION_ORDER[exam];
  if (!order) throw new Error(`Guide: no section order for "${exam}"`);
  const number = order.indexOf(slug) + 1;
  if (number === 0) throw new Error(`Guide: "${slug}" is not in the section order for "${exam}"`);
  const stops = order.filter((name) => published.some(({ section }) => section === name));
  const at = stops.indexOf(slug);
  const neighbour = (offset: number): Neighbour | null => {
    if (stops.length < 2) return null;
    const name = stops[(at + offset + stops.length) % stops.length];
    const { title, weightPct } = published.find(({ section }) => section === name)!;
    return { slug: name, title, weightPct, number: order.indexOf(name) + 1 };
  };
  return { number, total: order.length, previous: neighbour(-1), next: neighbour(1) };
}
