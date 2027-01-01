// Where learners' reports wait for a person (status "new"). Server only; no page or route reads the stored rows.
import "server-only";
import { createHmac, randomBytes } from "node:crypto";
import { createLimiter } from "@/components/contact/rules";
import { sectionPage, sectionParams } from "@/components/guide-section/load";
import type { QuestionPublic } from "@/components/question/types";
import type { ReportRow, ReportStore } from "@/components/report/server";
import { agentforceSalesConsultant } from "@/data/exams/agentforce-sales-consultant";
import { checkExams, checkItems, toPublic } from "./check/bank";
import { guideAnswerKeys } from "./guideChecks";
import { publicQuestions, storySample } from "./questions";

// ponytail: one process's memory, lost on restart. Becomes the Supabase `reports` table (reportId unique) and a shared
// limiter store. Until then production refuses reports (see reportsAreStored), so they stay queued on the device.
type Memory = { rows: Map<string, ReportRow>; recent: Map<string, number>; limiter: ReturnType<typeof createLimiter>; salt: Buffer };
const globalStore = globalThis as typeof globalThis & { __rlReports?: Memory };
export const memory = (globalStore.__rlReports ??= { rows: new Map(), recent: new Map(), limiter: createLimiter(), salt: randomBytes(32) });

/** REPORT_STORE=memory accepts reports in a production build, for tests. Real storage replaces this check. */
export const reportsAreStored = () => process.env.NODE_ENV !== "production" || process.env.REPORT_STORE === "memory";

export const store: ReportStore = {
  has: (reportId) => memory.rows.has(reportId),
  add: (row) => void memory.rows.set(row.reportId, row),
};

/** Keyed with a secret that changes on every start, so the hash can't be turned back into an address. */
export const hashed = (value: string) => createHmac("sha256", memory.salt).update(value).digest("base64url");

/** Tells the checker queue. Only the code and reason: the learner's words and email stay in the table. */
export function notify({ reportId, ref, topicId, reason }: ReportRow) {
  // ponytail: a log line until someone is named to receive reports; then an internal email or admin list.
  console.info(`[reports] new report ${reportId}: ${ref ?? topicId} (${reason})`);
}

const questions: QuestionPublic[] = [
  ...publicQuestions,
  agentforceSalesConsultant.question1,
  storySample,
  ...checkExams.flatMap((exam) => [...(checkItems(exam, "A") ?? []), ...(checkItems(exam, "B") ?? [])]).map(toPublic),
  ...Object.values(guideAnswerKeys).map(({ question }) => question),
];
export const questionsByRef = (ref: string) => questions.filter((question) => question.ref === ref);

const topics = new Set(
  sectionParams().flatMap(({ slug, section }) => (sectionPage(slug, section)?.section.topics ?? []).map(({ id }) => `${section}/${id}`)),
);
export const hasTopic = (sectionSlug: string, topicId: string) => topics.has(`${sectionSlug}/${topicId}`);
