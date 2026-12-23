// Read once at build: the legal pages' text, filled from config, and the launch gates around it.
import "server-only";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { CHANGES } from "../../../content/legal/changes";
import { EVENTS } from "@/config/events";
import { LEGAL, LEGAL_NAMES } from "@/config/legal";
import { PROCESSORS } from "@/config/processors";
import { STORAGE } from "@/config/storage";
import { fillTemplate, frontmatter, isDay, splitSections, type ProseSection } from "@/components/trustpages/logic";
import {
  changesFor,
  cookieProblem,
  lastUpdated,
  launchProblems,
  openLegal,
  openProcessors,
  personalFields,
  reviewStatus,
  type LegalPage,
  type OpenValue,
} from "./rules";
import { COLLECT, PAGE_TEXT, PRIVACY_VALUES, TERMS_VALUES } from "./values";

/** The live site. Preview and local builds show chips and the draft banner instead of failing. */
export const IS_LAUNCH = process.env.VERCEL_ENV === "production" || process.env.READYLINE_LAUNCH === "1";

// Each folder is named in full, so the build traces only these files.
const LEGAL_DIR = path.join(process.cwd(), "content", "legal");
const HASHES_FILE = path.join(process.cwd(), "content", ".legal-hashes.json");
const HASHES: Partial<Record<LegalPage, { reviewedOn: string; hash: string }>> = JSON.parse(readFileSync(HASHES_FILE, "utf8"));

// ---------------------------------------------------------------- guards that hold in every build

const cookie = cookieProblem(STORAGE, LEGAL.cookieBanner);
if (cookie) throw new Error(`[legal] ${cookie}`);
const personal = personalFields(EVENTS);
if (personal.length) throw new Error(`[legal] usage events may not collect personal data or free text: ${personal.join(", ")}`);

// ---------------------------------------------------------------- the two pages

export type LegalDoc = {
  updated: string;
  eyebrow: string;
  title: string;
  summary: string;
  sections: ProseSection[];
  changes: { date: string; summary: string }[];
};

function legalDoc(page: LegalPage, values: Record<string, string | number>): LegalDoc {
  const file = `content/legal/${page}.md`;
  const { data, body } = frontmatter(readFileSync(path.join(LEGAL_DIR, `${page}.md`), "utf8"), file);
  const { eyebrow, title, summary } = data;
  if (typeof eyebrow !== "string" || typeof title !== "string" || typeof summary !== "string") {
    throw new Error(`${file}: needs eyebrow, title and summary`);
  }
  const fill = (text: string) => fillTemplate(text, values, file);
  return {
    updated: lastUpdated(CHANGES, page),
    eyebrow,
    title,
    summary: fill(summary),
    sections: splitSections(body).sections.map((section) => ({ ...section, title: fill(section.title), body: fill(section.body) })),
    changes: changesFor(CHANGES, page).map(({ date, summary: line }) => ({ date, summary: line })),
  };
}

export const privacy = legalDoc("privacy", PRIVACY_VALUES);
export const terms = legalDoc("terms", TERMS_VALUES);

// ---------------------------------------------------------------- review: the text may not change after sign-off

/** What the reader sees, values included: the text, every config the tables print, and the changes log. */
const legalFacts = { ...LEGAL, review: null }; // signing off mustn't count as a change to the text
const printed = (doc: LegalDoc, extra: unknown) =>
  createHash("sha256").update(JSON.stringify([doc, legalFacts, PROCESSORS, PAGE_TEXT, extra])).digest("hex");
const hashes: Record<LegalPage, string> = {
  privacy: printed(privacy, [COLLECT, STORAGE, EVENTS]),
  terms: printed(terms, []),
};

if (process.env.LEGAL_RECORD === "1") {
  const { reviewedOn } = LEGAL.review;
  if (!reviewedOn || !isDay(reviewedOn)) throw new Error("[legal] LEGAL_RECORD=1 needs LEGAL.review.reviewedOn as YYYY-MM-DD");
  // Recording again under the same date would bless edits made after the review.
  for (const page of ["privacy", "terms"] as const) {
    const old = HASHES[page];
    if (old?.reviewedOn === reviewedOn && old.hash !== hashes[page]) {
      throw new Error(`[legal] /${page} changed after the ${reviewedOn} review. Get it reviewed again and set a new reviewedOn before recording.`);
    }
  }
  const next = { privacy: { reviewedOn, hash: hashes.privacy }, terms: { reviewedOn, hash: hashes.terms } };
  writeFileSync(HASHES_FILE, `${JSON.stringify(next, null, 2)}\n`);
  Object.assign(HASHES, next);
  console.warn(`[legal] recorded the reviewed text of /privacy and /terms for ${reviewedOn}`);
}

const reviews = {
  privacy: reviewStatus(LEGAL.review.reviewedOn, HASHES.privacy, hashes.privacy),
  terms: reviewStatus(LEGAL.review.reviewedOn, HASHES.terms, hashes.terms),
};

// ---------------------------------------------------------------- open values and the launch gate

/** The line in a config file that holds a value, for /dev/legal-todo. Searched from the exported value, past the types. */
const CONFIG_LINES: Record<string, string[]> = {
  "src/config/legal.ts": readFileSync(path.join(process.cwd(), "src", "config", "legal.ts"), "utf8").split("\n"),
  "src/config/processors.ts": readFileSync(path.join(process.cwd(), "src", "config", "processors.ts"), "utf8").split("\n"),
};

function lineOf(file: string, key: string) {
  const lines = CONFIG_LINES[file];
  const role = /^(?:processor|region):(.+)$/.exec(key)?.[1];
  const needle = role ? `role: "${role}"` : `${key.split(".").at(-1)}:`;
  const from = lines.findIndex((line) => line.startsWith("export const LEGAL:") || line.startsWith("export const PROCESSORS"));
  return lines.findIndex((line, i) => i > from && line.includes(needle)) + 1;
}

export const openValues: (OpenValue & { line: number })[] = [...openLegal(LEGAL, LEGAL_NAMES), ...openProcessors(PROCESSORS)].map((value) => ({
  ...value,
  line: lineOf(value.file, value.key),
}));

export const problems = launchProblems(openValues, reviews, STORAGE);

if (IS_LAUNCH && problems.length) {
  throw new Error(`[legal] /privacy and /terms can't launch yet:\n${problems.map((problem) => `  - ${problem}`).join("\n")}`);
}
if (!IS_LAUNCH && problems.length) {
  console.warn(`[legal] ${problems.length} item(s) block launch; see /dev/legal-todo`);
}
