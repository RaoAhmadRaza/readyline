// Pure helpers for the trust pages (/method, /corrections, /updates, /refunds). No imports, so `node --test`
// loads this file directly.

// ---------------------------------------------------------------- dates

const DAY = (iso: string) => new Date(`${iso}T00:00:00Z`);
export const isDay = (value: unknown): value is string =>
  typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(DAY(value).getTime()) && DAY(value).toISOString().startsWith(value);

export const formatDay = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(DAY(iso));
export const monthLabel = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(DAY(iso));
export const monthId = (iso: string) => monthLabel(iso).toLowerCase().replace(/\s+/g, "-");

/** Newest first, one group per month. */
export function groupByMonth<T extends { date: string }>(items: T[]) {
  const groups: { id: string; title: string; items: T[] }[] = [];
  for (const item of items.toSorted((a, b) => b.date.localeCompare(a.date))) {
    const id = monthId(item.date);
    const group = groups.at(-1);
    if (group?.id === id) group.items.push(item);
    else groups.push({ id, title: monthLabel(item.date), items: [item] });
  }
  return groups;
}

// ---------------------------------------------------------------- frontmatter and sections

function scalar(raw: string): unknown {
  const value = raw.trim();
  if (/^".*"$/.test(value) || /^\[.*\]$/.test(value)) return JSON.parse(value);
  if (/\s#/.test(value)) throw new Error("quote text that contains \" #\"");
  const plain = value;
  if (plain === "null" || plain === "") return null;
  if (plain === "true" || plain === "false") return plain === "true";
  if (/^-?\d+(\.\d+)?$/.test(plain)) return Number(plain);
  return plain;
}

/** `---` frontmatter of scalars, quoted strings and JSON arrays, then the body. Throws with the file's name. */
export function frontmatter(raw: string, file: string): { data: Record<string, unknown>; body: string } {
  const match = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(raw.replace(/\r\n/g, "\n"));
  if (!match) throw new Error(`${file}: missing the --- frontmatter block`);
  const data: Record<string, unknown> = {};
  for (const line of match[1].split("\n")) {
    if (!line.trim()) continue;
    const pair = /^(\w+):(.*)$/.exec(line);
    if (!pair) throw new Error(`${file}: can't read the frontmatter line "${line}"`);
    try {
      data[pair[1]] = scalar(pair[2]);
    } catch {
      throw new Error(`${file}: "${pair[1]}" is not valid`);
    }
  }
  return { data, body: match[2] };
}

export type ProseSection = { id: string; title: string; body: string };

/** "## Title {#id}" sections. Text before the first heading is the intro. */
export function splitSections(body: string): { intro: string; sections: ProseSection[] } {
  const parts = body.split(/^## (.+?)\s*\{#([a-z0-9-]+)\}\s*$/m);
  const sections: ProseSection[] = [];
  for (let i = 1; i < parts.length; i += 3) sections.push({ title: parts[i], id: parts[i + 1], body: parts[i + 2].trim() });
  const stray = [parts[0], ...sections.map(({ body }) => body)].join("\n").match(/^## .*$/m);
  if (stray) throw new Error(`"${stray[0]}" needs an id: "## Title {#id}"`);
  return { intro: parts[0].trim(), sections };
}

/** Puts config values into text: "{windowDays}" → "14". An unknown name fails the build. */
export function fillTemplate(text: string, values: Record<string, string | number>, file: string) {
  return text.replace(/\{(\w+)\}/g, (_, name: string) => {
    if (!(name in values)) throw new Error(`${file}: no value for {${name}}`);
    return String(values[name]);
  });
}

const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
/** Small counts in prose read as words ("two mocks"); larger ones stay digits. */
export const numberWord = (n: number) => WORDS[n] ?? String(n);

// ---------------------------------------------------------------- "last updated" and the content hash

export type HashRecord = { updated: string; hash: string };

/** What the reader sees, hashed: the filled text, so a config change counts as a change too. */
export const printedText = (doc: { title: string; summary: string; sections: ProseSection[] }) =>
  JSON.stringify([doc.title, doc.summary, doc.sections]);

/**
 * The text of /method or /refunds may change only with a new `updated` date.
 * fail: changed under the recorded date. record: a new date whose hash isn't stored yet.
 */
export function hashStatus(stored: HashRecord | undefined, current: HashRecord): "ok" | "record" | "fail" {
  if (!stored) return "record";
  if (stored.hash === current.hash) return stored.updated === current.updated ? "ok" : "record";
  return stored.updated === current.updated ? "fail" : "record";
}

// ---------------------------------------------------------------- method values

/** "60 q · 105 min · pass 65%" → 65. */
export function passPctOf(meta: string) {
  const match = /pass (\d+)%/.exec(meta);
  if (!match) throw new Error(`Method: no pass mark in "${meta}"`);
  return Number(match[1]);
}

/** The ready line in marks: the pass percentage plus the margin, of the exam's questions. */
export const readyScore = (questions: number, passPct: number, marginPoints: number) =>
  Math.round((questions * (passPct + marginPoints)) / 100);

/** Screen 6's rule: exam questions × the share missed, rounded. */
export const marksAtRisk = (examQuestions: number, missedPct: number) => Math.round((examQuestions * missedPct) / 100);

/** "Does it work?": nothing until there are enough answers, then the share, with the count beside it. */
export function resultsFigure(outcomes: { ready: boolean; passed: boolean }[], min: number) {
  const ready = outcomes.filter((outcome) => outcome.ready);
  if (ready.length < min) return null;
  return { passedPct: Math.round((ready.filter(({ passed }) => passed).length / ready.length) * 100), answers: ready.length };
}

// ---------------------------------------------------------------- corrections

export type Correction = {
  date: string;
  ref: string;
  exam: string;
  section: string;
  wrong: string;
  changed: string;
  rescored: boolean;
  rescoredOn?: string;
  foundBy: "learner" | "recheck" | "release";
};

export const FOUND_BY: Record<Correction["foundBy"], string> = {
  learner: "A learner report",
  recheck: "Our recheck",
  release: "Release watch",
};

/** Short keys in reference codes and URLs (?exam=b2c), and the exam each stands for. */
export const EXAM_KEYS = { b2c: "b2c-commerce-developer", afs: "agentforce-sales-consultant" } as const;
export type ExamKey = keyof typeof EXAM_KEYS;

const PREFIXES = Object.keys(EXAM_KEYS).map((key) => key.toUpperCase());

/** Any way of typing a reference: "b2c0142", "B2C 0142", "#b2c-0142" → "#B2C-0142". A bare prefix stays a prefix. */
export function normaliseRef(input: string) {
  const compact = input.toUpperCase().replace(/[#\s\-–_]/g, "");
  if (!compact) return "";
  const prefix = PREFIXES.find((p) => compact.startsWith(p));
  if (!prefix) return `#${compact}`;
  const rest = compact.slice(prefix.length);
  return rest ? `#${prefix}-${rest}` : `#${prefix}`;
}

/** Exact or prefix match on the normalised code. */
export const refMatches = (ref: string, query: string) => {
  const wanted = normaliseRef(query);
  return wanted === "" || normaliseRef(ref).startsWith(wanted);
};

/** The anchor id of a correction card: "#B2C-0142" → "B2C-0142". */
export const refId = (ref: string) => normaliseRef(ref).slice(1);

export const CORRECTIONS_PAGE = 50;

/** One page of the filtered log, newest first. */
export function correctionsPage(all: Correction[], { exam, q, page }: { exam?: string; q?: string; page: number }) {
  const matching = all
    .filter((entry) => (!exam || entry.exam === exam) && refMatches(entry.ref, q ?? ""))
    .toSorted((a, b) => b.date.localeCompare(a.date) || a.ref.localeCompare(b.ref));
  const start = (page - 1) * CORRECTIONS_PAGE;
  return { items: matching.slice(start, start + CORRECTIONS_PAGE), total: matching.length };
}

/** Malformed rows fail loudly: a correction must be complete and dated. */
export function checkCorrection(entry: Correction, source: string): Correction {
  const ok =
    isDay(entry.date) &&
    new RegExp(`^#(${PREFIXES.join("|")})-\\d{4}$`).test(entry.ref) &&
    entry.exam in EXAM_KEYS &&
    typeof entry.section === "string" &&
    typeof entry.wrong === "string" &&
    typeof entry.changed === "string" &&
    typeof entry.rescored === "boolean" &&
    (!entry.rescored || isDay(entry.rescoredOn)) &&
    entry.foundBy in FOUND_BY;
  if (!ok) throw new Error(`${source}: correction ${entry.ref ?? "?"} is incomplete`);
  return entry;
}

// ---------------------------------------------------------------- updates

export type BankChange = { date: string; exam: string; ref: string; kind: "rechecked" | "updated" | "retired" | "added" };
export type ChangeCounts = Record<BankChange["kind"], number>;

/** Counted from the question bank's change log, between two dates (inclusive), never typed. */
export function countChanges(log: BankChange[], exam: string, from: string, to: string): ChangeCounts {
  const counts: ChangeCounts = { rechecked: 0, updated: 0, retired: 0, added: 0 };
  const seen = new Set<string>();
  for (const change of log) {
    if ((exam !== "all" && change.exam !== exam) || change.date < from || change.date > to) continue;
    const key = `${change.kind}:${change.ref}`;
    if (seen.has(key)) continue;
    seen.add(key);
    counts[change.kind] += 1;
  }
  return counts;
}

export type UpdateEntry = {
  slug: string;
  date: string;
  exam: string;
  title: string;
  kind: "release" | "rules" | "content";
  draft: boolean;
  changesFrom: string | null;
  changesTo: string | null;
  methodAnchor: string | null;
  guideTopics: string[];
  corrections: string[];
  body: string;
};

export function parseUpdate(raw: string, file: string): UpdateEntry {
  const { data, body } = frontmatter(raw, file);
  const slug = /^(\d{4}-\d{2}-\d{2})-([a-z0-9-]+)\.md$/.exec(file);
  if (!slug) throw new Error(`${file}: name it YYYY-MM-DD-slug.md`);
  if (data.date !== slug[1] || !isDay(data.date)) throw new Error(`${file}: "date" must match the file name`);
  if (!["release", "rules", "content"].includes(data.kind as string)) throw new Error(`${file}: "kind" must be release, rules or content`);
  if (typeof data.title !== "string" || typeof data.exam !== "string") throw new Error(`${file}: needs "title" and "exam"`);
  const list = (key: string) => {
    const value = data[key] ?? [];
    if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) throw new Error(`${file}: "${key}" must be a list`);
    return value as string[];
  };
  const day = (key: string) => {
    const value = data[key] ?? null;
    if (value !== null && !isDay(value)) throw new Error(`${file}: "${key}" must be YYYY-MM-DD`);
    return value as string | null;
  };
  const entry: UpdateEntry = {
    slug: `${slug[1]}-${slug[2]}`,
    date: data.date,
    exam: data.exam,
    title: data.title,
    kind: data.kind as UpdateEntry["kind"],
    draft: data.draft === true,
    changesFrom: day("changesFrom"),
    changesTo: day("changesTo"),
    methodAnchor: typeof data.methodAnchor === "string" ? data.methodAnchor : null,
    guideTopics: list("guideTopics"),
    corrections: list("corrections"),
    body: body.trim(),
  };
  if (entry.kind === "release" && (!entry.changesFrom || !entry.changesTo)) throw new Error(`${file}: a release entry needs changesFrom and changesTo`);
  if (entry.kind === "rules" && !/^Why:/m.test(entry.body)) throw new Error(`${file}: a rules entry needs a "Why:" paragraph`);
  return entry;
}

const xml = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** RSS 2.0 for /updates.xml. */
export function rss(entries: { slug: string; date: string; title: string; description: string }[], site: string, lastBuild: string) {
  const items = entries
    .map(
      (entry) =>
        `<item><title>${xml(entry.title)}</title><link>${xml(`${site}/updates#${entry.slug}`)}</link>` +
        `<guid isPermaLink="true">${xml(`${site}/updates#${entry.slug}`)}</guid>` +
        `<pubDate>${DAY(entry.date).toUTCString()}</pubDate><description>${xml(entry.description)}</description></item>`,
    )
    .join("");
  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>Readyline updates</title>` +
    `<link>${xml(`${site}/updates`)}</link><description>What we changed after each Salesforce release and exam update.</description>` +
    `<language>en</language><lastBuildDate>${DAY(lastBuild).toUTCString()}</lastBuildDate>${items}</channel></rss>\n`
  );
}
