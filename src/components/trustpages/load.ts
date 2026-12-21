// Read once at build: the trust pages' text, the updates log and every value they print from config.
import "server-only";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { PLAN, PLAN_PROPOSALS } from "@/config/plan";
import { QUESTION_BANK } from "@/config/questionBank";
import { READY } from "@/config/ready";
import { REFUNDS } from "@/config/refunds";
import { RELEASES } from "@/config/releases";
import { REVIEWS } from "@/config/reviews";
import { SITE } from "@/config/site";
import { BANK_CHANGES, UPDATES_SINCE } from "@/data/bankChanges";
import { CORRECTIONS } from "@/data/corrections";
import { exams } from "@/data/exams";
import { guideFor } from "@/components/guide/load";
import { checkItems, SECTION_WEIGHTS } from "@/mocks/check/bank";
import {
  checkCorrection,
  countChanges,
  EXAM_KEYS,
  type ExamKey,
  fillTemplate,
  frontmatter,
  hashStatus,
  isDay,
  marksAtRisk,
  numberWord,
  parseUpdate,
  passPctOf,
  printedText,
  readyScore,
  refId,
  splitSections,
  type BankChange,
  type ChangeCounts,
  type HashRecord,
  type ProseSection,
  type UpdateEntry,
} from "./logic";

const IS_PRODUCTION = process.env.NODE_ENV === "production";
// Each folder is named in full, so the build traces only these files.
const TRUST_DIR = path.join(process.cwd(), "content", "trust");
const UPDATES_DIR = path.join(process.cwd(), "content", "updates");

export { EXAM_KEYS, type ExamKey } from "./logic";
export const examName = (slug: string) => exams.find((exam) => exam.slug === slug)?.name ?? slug;
const keyOf = (slug: string) => (Object.keys(EXAM_KEYS) as ExamKey[]).find((key) => EXAM_KEYS[key] === slug);

// ---------------------------------------------------------------- values the pages print

const questionsOf = (meta: string) => Number(/^(\d+) q/.exec(meta)?.[1] ?? NaN);
const list = (items: string[]) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`);
const proposal = (key: keyof typeof PLAN, text: string) => (PLAN_PROPOSALS.includes(key) ? `${text} (proposal)` : text);
const capital = (text: string) => text[0].toUpperCase() + text.slice(1);
const hours = (minutes: number) => (minutes % 60 === 0 ? `${minutes / 60} hours` : `${minutes} minutes`);

export const readyLines = exams.map(({ slug, name, meta }) => {
  const questions = questionsOf(meta);
  return { slug, name, questions, score: readyScore(questions, passPctOf(meta), READY.marginPoints) };
});

/** Mock + check + practice per exam. The check's share is counted from the check bank itself. */
function pools() {
  const lines = exams.map(({ slug }) => {
    const check = (checkItems(slug, "A")?.length ?? 0) + (checkItems(slug, "B")?.length ?? 0);
    const mock = QUESTION_BANK.mocks * QUESTION_BANK.questionsPerMock;
    return `${mock} mock + ${check} check + ${QUESTION_BANK.practice} practice = ${mock + check + QUESTION_BANK.practice} per exam`;
  });
  if (new Set(lines).size !== 1) throw new Error(`Method: the exams' question pools differ (${lines.join(" / ")}); /method#pools prints one`);
  return lines[0];
}

/** The worked example: B2C's biggest and smallest sections, with sample check scores. */
const RISK_EXAMPLE = { exam: EXAM_KEYS.b2c, rows: [{ section: "Application development", missedPct: 30 }, { section: "Setup", missedPct: 60 }] };
const b2cQuestions = questionsOf(exams.find(({ slug }) => slug === RISK_EXAMPLE.exam)!.meta);
export const riskRows = RISK_EXAMPLE.rows.map(({ section, missedPct }) => {
  const weight = SECTION_WEIGHTS[RISK_EXAMPLE.exam]?.[section];
  if (weight === undefined) throw new Error(`Method: "${section}" is not a B2C section`);
  const examQuestions = Math.round((b2cQuestions * weight) / 100);
  return { section, examQuestions, missedPct, atRisk: marksAtRisk(examQuestions, missedPct) };
});

const days = (n: number) => `${n} day${n === 1 ? "" : "s"}`;
const supportLink = `[${SITE.supportEmail}](mailto:${SITE.supportEmail})`;

export const METHOD_VALUES: Record<string, string | number> = {
  lowSection: riskRows[1].section,
  highSection: riskRows[0].section,
  reviewDays: `${list(REVIEWS.intervals.map(String))} days`,
  wrongResetsTo: days(REVIEWS.wrongResetsTo),
  mocks: capital(numberWord(PLAN.mocks)),
  mockWindowDays: PLAN.mockWindowDays,
  mockMinutes: PLAN.mockMinutes,
  minutesNeeded: proposal(
    "minutesNeeded",
    list(exams.map(({ slug, name }) => `${hours(PLAN.minutesNeeded[slug])} of study for ${name}`)),
  ),
  targetWeeksNoDate: proposal("targetWeeksNoDate", `an exam ${PLAN.targetWeeksNoDate} weeks away`),
  mocksInRow: numberWord(READY.mocksInRow),
  readyLines: list(readyLines.map(({ score, questions, name }) => `${score} of ${questions} for ${name}`)),
  marginPoints: READY.marginPoints,
  sectionMinPct: READY.sectionMinPct,
  freshDays: READY.freshDays,
  pools: pools(),
};

export const REFUND_VALUES: Record<string, string | number> = {
  windowDays: REFUNDS.windowDays,
  mockLimit: numberWord(REFUNDS.mockLimit),
  replyTime: REFUNDS.replyTime,
  supportEmail: supportLink,
};

// ---------------------------------------------------------------- method and refunds text

export type TrustDoc = { updated: string; eyebrow: string; title: string; summary: string; sections: ProseSection[] };

const HASHES_FILE = path.join(process.cwd(), "content", ".trust-hashes.json");
const HASHES: Record<string, HashRecord> = JSON.parse(readFileSync(HASHES_FILE, "utf8"));
const RECORD = "TRUST_RECORD=1 npm run build";

function trustDoc(name: "method" | "refunds", values: Record<string, string | number>): TrustDoc {
  const file = `content/trust/${name}.md`;
  const raw = readFileSync(path.join(TRUST_DIR, `${name}.md`), "utf8");
  const { data, body } = frontmatter(raw, file);
  const { updated, eyebrow, title, summary } = data;
  if (!isDay(updated)) throw new Error(`${file}: "updated" must be YYYY-MM-DD`);
  if (typeof eyebrow !== "string" || typeof title !== "string" || typeof summary !== "string") {
    throw new Error(`${file}: needs eyebrow, title and summary`);
  }

  const fill = (text: string) => fillTemplate(text, values, file);
  const doc: TrustDoc = {
    updated,
    eyebrow,
    title: fill(title),
    summary: fill(summary),
    sections: splitSections(body).sections.map((section) => ({ ...section, title: fill(section.title), body: fill(section.body) })),
  };

  // "Last updated" must be true. The hash covers the printed text, so a config value changing counts too.
  const current = { updated, hash: createHash("sha256").update(printedText(doc)).digest("hex") };
  const status = hashStatus(HASHES[name], current);
  if (status === "fail") throw new Error(`${file}: the printed text changed but "updated" is still ${updated}. Bump the date, then run ${RECORD}`);
  if (status === "record") {
    if (process.env.TRUST_RECORD === "1") {
      HASHES[name] = current;
      writeFileSync(HASHES_FILE, `${JSON.stringify(HASHES, null, 2)}\n`);
      console.warn(`[trust] ${file}: recorded the text for ${updated}`);
    } else if (IS_PRODUCTION) {
      throw new Error(`${file}: "updated" is ${updated} but that text isn't recorded. Run ${RECORD}`);
    } else {
      console.warn(`[trust] ${file}: new text or date not recorded yet; run ${RECORD}`);
    }
  }
  return doc;
}

export const method = trustDoc("method", METHOD_VALUES);
export const refunds = trustDoc("refunds", REFUND_VALUES);

if (SITE.supportEmail.endsWith(".example")) {
  console.warn(`[trust] the support address is still the placeholder ${SITE.supportEmail} (src/config/site.ts)`);
}

// ---------------------------------------------------------------- updates

/** Dev only: a sample change log, so the release entry's counts have something to count. */
const changeLog: BankChange[] = IS_PRODUCTION
  ? BANK_CHANGES
  : [...BANK_CHANGES, ...JSON.parse(readFileSync(path.join(process.cwd(), "fixtures", "bank-changes.sample.json"), "utf8"))];

export type UpdateView = Omit<UpdateEntry, "guideTopics" | "corrections"> & {
  examLabel: string;
  counts: ChangeCounts | null;
  links: { href: string; label: string }[];
};

/** "setup#cartridge-paths" → a link to that topic, titled from the guide itself. Unknown topics fail the build. */
function guideLink(exam: string, topic: string, file: string) {
  const [section, slug] = topic.split("#");
  const guideSection = guideFor(exam)?.sections.find((s) => s.section === section);
  const title = slug ? guideSection?.topics.find((t) => t.slug === slug)?.title : guideSection?.title;
  if (!title) throw new Error(`${file}: no guide topic "${topic}" for ${exam}`);
  return { href: `/exams/${exam}/guide/${section}${slug ? `#${slug}` : ""}`, label: `Guide: ${title}` };
}

function loadUpdates() {
  const values = METHOD_VALUES;
  const all = readdirSync(UPDATES_DIR)
    .filter((file) => file.endsWith(".md"))
    .map((file) => {
      const entry = parseUpdate(readFileSync(path.join(UPDATES_DIR, file), "utf8"), file);
      const fill = (text: string) => fillTemplate(text, values, file);
      return { ...entry, title: fill(entry.title), body: fill(entry.body), file };
    });

  const drafts = all.filter(({ draft }) => draft);
  if (drafts.length && IS_PRODUCTION) console.warn(`[trust] ${drafts.length} draft update(s) left out of /updates: ${drafts.map(({ file }) => file).join(", ")}`);

  return all
    .filter(({ draft }) => !draft || !IS_PRODUCTION)
    .toSorted((a, b) => b.date.localeCompare(a.date))
    .map(({ file, guideTopics, corrections, ...entry }): UpdateView => {
      if (entry.exam !== "all" && !keyOf(entry.exam)) throw new Error(`${file}: unknown exam "${entry.exam}"`);
      // A published entry may only link corrections that exist (drafts may point at sample ones).
      for (const ref of corrections) {
        if (!entry.draft && !CORRECTIONS.some((c) => c.ref === ref)) throw new Error(`${file}: no correction ${ref}`);
      }
      const exam = entry.exam === "all" ? "all" : keyOf(entry.exam)!;
      const counts = entry.kind === "release" ? countChanges(changeLog, exam, entry.changesFrom!, entry.changesTo!) : null;
      // "0 questions rechecked" from an empty log would be a false statement.
      if (counts && !entry.draft && Object.values(counts).every((n) => n === 0)) {
        throw new Error(`${file}: no bank changes between ${entry.changesFrom} and ${entry.changesTo}; a release entry needs the change log`);
      }
      return {
        ...entry,
        examLabel: entry.exam === "all" ? "All exams" : examName(entry.exam),
        counts,
        links: [
          ...guideTopics.map((topic) => guideLink(entry.exam, topic, file)),
          ...corrections.map((ref) => ({ href: `/corrections#${refId(ref)}`, label: `Correction ${ref}` })),
        ],
      };
    });
}

export const updates = loadUpdates();
export const updatesUpdated = updates[0]?.date ?? UPDATES_SINCE;

export const releases = RELEASES;
const undated = RELEASES.filter(({ releaseDate }) => !releaseDate);
if (undated.length) console.warn(`[trust] release dates missing for ${undated.map(({ name }) => name).join(", ")} (src/config/releases.ts)`);

// ---------------------------------------------------------------- corrections

export const corrections = CORRECTIONS.map((row) => checkCorrection(row, "src/data/corrections.ts"));
