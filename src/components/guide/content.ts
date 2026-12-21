// Pure: reads one guide section file (content/guide/<exam>/<section>.md) and computes what the overview shows.
// No imports, so `node --test` can load it directly.

export type GuideTopic = { title: string; slug: string };

export type GuideSectionMeta = {
  section: string;
  title: string;
  weightPct: number;
  approxQuestions: number;
  summary: string;
  status: "published" | "coming-soon";
  /** YYYY-MM-DD, or null for a section not written yet. */
  lastChecked: string | null;
  updatedFor: string | null;
  order: number;
  draft: boolean;
};

export type GuideSection = GuideSectionMeta & { topics: GuideTopic[]; words: number; minutes: number };

export const WORDS_PER_MINUTE = 220;

/** Words in the reading text: headings and paragraphs, without Markdown marks or heading ids. */
export const countWords = (body: string) =>
  body
    .replace(/\{#[^}]*\}/g, "")
    .replace(/[#*_`>[\]()-]/g, " ")
    .split(/\s+/)
    .filter((word) => /[\p{L}\p{N}]/u.test(word)).length;

export const readingMinutes = (words: number) => Math.max(1, Math.ceil(words / WORDS_PER_MINUTE));

/** The scalar YAML the guide files use: quoted or plain strings, numbers, booleans and null. Comments are dropped. */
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

/** Throws with the file's name, so a broken file fails the build instead of showing a wrong page. */
export function parseGuideFile(raw: string, file: string): GuideSection {
  const match = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(raw.replace(/\r\n/g, "\n"));
  if (!match) throw new Error(`${file}: missing the --- frontmatter block`);
  const [, head, body] = match;
  const data: Record<string, unknown> = {};
  for (const line of head.split("\n")) {
    const pair = /^(\w+):(.*)$/.exec(line);
    if (pair) data[pair[1]] = scalar(pair[2]);
  }

  const need = (key: string, type: "string" | "number") => {
    if (typeof data[key] !== type) throw new Error(`${file}: "${key}" must be a ${type}`);
    return data[key];
  };
  const date = (key: string) => {
    const value = data[key] ?? null;
    if (value !== null && !(typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value))) {
      throw new Error(`${file}: "${key}" must be YYYY-MM-DD or null`);
    }
    return value as string | null;
  };
  if (data.status !== "published" && data.status !== "coming-soon") throw new Error(`${file}: "status" must be published or coming-soon`);

  const topics = [...body.matchAll(/^## (.+?)\s*\{#([a-z0-9-]+)\}\s*$/gm)].map(([, title, slug]) => ({ title, slug }));
  if (data.status === "published" && topics.length === 0) throw new Error(`${file}: a published section needs "## Title {#slug}" topics`);
  if (new Set(topics.map(({ slug }) => slug)).size !== topics.length) throw new Error(`${file}: two topics share an id`);
  const updatedFor = data.updatedFor ?? null;
  if (updatedFor !== null && typeof updatedFor !== "string") throw new Error(`${file}: "updatedFor" must be text or null`);

  const words = countWords(body);
  return {
    section: need("section", "string") as string,
    title: need("title", "string") as string,
    weightPct: need("weightPct", "number") as number,
    approxQuestions: need("approxQuestions", "number") as number,
    summary: need("summary", "string") as string,
    status: data.status,
    lastChecked: date("lastChecked"),
    updatedFor,
    order: need("order", "number") as number,
    draft: data.draft === true,
    topics,
    words,
    minutes: readingMinutes(words),
  };
}

/** The build fails when a section's weight or question count drifts from the exam data. */
export function checkAgainstExam(sections: GuideSection[], examSections: { name: string; weight: number }[], examQuestions: number) {
  for (const { name, weight } of examSections) {
    const section = sections.find(({ title }) => title === name);
    if (!section) throw new Error(`Guide: no section file for "${name}"`);
    if (section.weightPct !== weight) throw new Error(`Guide: "${name}" has weightPct ${section.weightPct}, the exam data says ${weight}`);
    const questions = Math.round((examQuestions * weight) / 100);
    if (section.approxQuestions !== questions) {
      throw new Error(`Guide: "${name}" has approxQuestions ${section.approxQuestions}, ${weight}% of ${examQuestions} is ${questions}`);
    }
  }
  const extra = sections.find(({ title }) => !examSections.some(({ name }) => name === title));
  if (extra) throw new Error(`Guide: "${extra.title}" is not a section of this exam`);
}

/** Largest weight first; the file's `order` breaks ties. */
export const byWeight = (sections: GuideSection[]) => sections.toSorted((a, b) => b.weightPct - a.weightPct || a.order - b.order);

export const formatDate = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));

/** "4 sections · 35 topics · last checked 12 Dec 2026", leaving out what doesn't exist yet. */
export function metaLine(sections: GuideSection[]) {
  const topics = sections.reduce((sum, { topics }) => sum + topics.length, 0);
  const latest = sections.map(({ lastChecked }) => lastChecked).filter((date) => date !== null).toSorted().at(-1);
  return [
    `${sections.length} sections`,
    topics > 0 && `${topics} topics`,
    latest && `last checked ${formatDate(latest)}`,
  ]
    .filter(Boolean)
    .join(" · ");
}

/** The build warning while any section is still a draft; null once none are. */
export function draftWarning(guides: { exam: string; sections: GuideSection[] }[]) {
  const drafts = guides.flatMap(({ exam, sections }) => sections.filter(({ draft }) => draft).map(({ section }) => `${exam}/${section}`));
  return drafts.length === 0
    ? null
    : `[guide] ${drafts.length} guide sections are drafts (draft: true): ${drafts.join(", ")}. Write and check them before launch.`;
}
