// Mock plan storage until Supabase: plans by id, each owned by one guest. Screen 8.
import { QUESTION_BANK } from "@/config/questionBank";
import { checkQuestions } from "@/data/checks";
import { GUEST_COOKIE } from "@/data/checks/sessionStore";
import { WORDS_PER_MINUTE } from "@/components/guide-section/content";
import { guideFor } from "@/components/guide/load";
import type { ExamPageData } from "@/data/exams/types";
import { WEEKDAYS, type PlanInputs, type Weekday } from "@/components/plan/logic";
import { parseFinishedSession } from "@/components/result/session";
import { buildPlan, type Plan, type PlanDone, type PlanMode, type Waiting } from "@/lib/planBuilder";
import { PLAN_CONFIG } from "@/lib/planConfig";
import { pointsAtRisk } from "@/lib/pointsAtRisk";
import { CHECK_LENGTH } from "./check/logic";

export { GUEST_COOKIE };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isGuestId = (value: unknown): value is string => typeof value === "string" && UUID.test(value);

/** What the plan (and the sign-in migration) needs from a finished check. */
export type CheckSummary = {
  sessionId: string;
  result: { section: string; atRisk: number }[];
  missed: { questionId: string; checkedAt: string }[];
  /** Every answer, for merging into an account: the newer answer per question wins. */
  answers: Record<string, { correct: boolean; dontKnow: boolean; at: string }>;
};

export type PlanRecord = { guestId: string; exam: string; inputs: PlanInputs; check: CheckSummary | null; plan: Plan };

// ponytail: in-memory and per server process (kept across dev reloads on globalThis); Supabase replaces it.
const holder = globalThis as typeof globalThis & { __rlPlans?: Map<string, PlanRecord> };
const plans = (holder.__rlPlans ??= new Map());

export const getPlanRecord = (id: string) => plans.get(id) ?? null;
export const plansForGuest = (guestId: string) => [...plans.values()].filter((record) => record.guestId === guestId);
export const deleteGuestPlans = (guestId: string) => {
  for (const [id, record] of plans) if (record.guestId === guestId) plans.delete(id);
};

const isInstant = (value: unknown): value is string => typeof value === "string" && !Number.isNaN(Date.parse(value));

/**
 * The finished check as the browser mirrored it (`rl:check:<exam>`). Untrusted: anything malformed is null.
 * ponytail: the mock trusts the browser's right/wrong flags; with Supabase the server reads the session by id.
 */
export function checkSummary(exam: ExamPageData, raw: unknown): CheckSummary | null {
  const finished = parseFinishedSession(raw, exam.slug, checkQuestions(exam.slug));
  if (!finished) return null;
  const rawAnswers = (raw as { answers: Record<string, { at?: unknown }> }).answers;
  const fallback = new Date().toISOString();
  const answers = Object.fromEntries(
    finished.items.map(({ question, correct, dontKnow }) => {
      const at = rawAnswers[question.id]?.at;
      return [question.id, { correct, dontKnow, at: isInstant(at) ? new Date(at).toISOString() : fallback }];
    }),
  );
  return { sessionId: finished.sessionId, ...ranked(exam, answers), answers };
}

/** Sections by marks at risk, and the missed questions, from the answers to this exam's check questions. */
function ranked(exam: ExamPageData, answers: CheckSummary["answers"]): Pick<CheckSummary, "result" | "missed"> {
  const sectionOf = new Map(checkQuestions(exam.slug).map(({ id, section }) => [id, section]));
  const items = Object.entries(answers).flatMap(([id, answer]) => {
    const section = sectionOf.get(id);
    return section ? [{ id, section, ...answer }] : [];
  });
  const sections = exam.sections.map(({ name, approx, weight }) => ({ section: name, examQuestions: approx, weightPct: weight }));
  return {
    result: pointsAtRisk(sections, items).map(({ section, atRisk }) => ({ section, atRisk })),
    missed: items.filter(({ correct }) => !correct).map(({ id, at }) => ({ questionId: id, checkedAt: at })),
  };
}

/** The answers in a check this server saved, finished or not. */
export function sessionAnswers(exam: ExamPageData, session: unknown): CheckSummary["answers"] {
  const saved = (session as { answers?: Record<string, CheckSummary["answers"][string]> } | null)?.answers ?? {};
  return Object.fromEntries(
    checkQuestions(exam.slug).flatMap(({ id }) => {
      const answer = saved[id];
      return answer ? [[id, { correct: answer.correct, dontKnow: answer.dontKnow, at: answer.at }]] : [];
    }),
  );
}

/** An account's finished check for one exam, or null: the plan can then start with the weakest sections on any device. */
export function accountCheck(exam: ExamPageData, answers: CheckSummary["answers"] = {}): CheckSummary | null {
  if (Object.keys(answers).length < CHECK_LENGTH) return null;
  return { sessionId: "account", ...ranked(exam, answers), answers };
}

const minutesOf = (inputs: PlanInputs) => Object.fromEntries(WEEKDAYS.map((day) => [day, inputs.minutes[day] ?? 0])) as Record<Weekday, number>;

type PlanOptions = { mode?: PlanMode; mocksTaken?: number; done?: PlanDone; waiting?: readonly Waiting[] };

function planFor(exam: ExamPageData, record: Omit<PlanRecord, "plan">, id: string, today: string, version: number, options: PlanOptions = {}) {
  return buildPlan({
    id,
    version,
    exam,
    result: record.check?.result ?? [],
    missed: record.check?.missed ?? [],
    examDate: record.inputs.noDate ? null : record.inputs.examDate,
    minutes: minutesOf(record.inputs),
    timeZone: record.inputs.timeZone,
    today,
    ...options,
    config: PLAN_CONFIG,
    practiceQuestions: QUESTION_BANK.practice,
    // Published topics only, so a Read task always opens a real page.
    topics: Object.fromEntries((guideFor(exam.slug)?.sections ?? []).map(({ title, topics }) => [title, topics.map(({ id, title: name, words }) => ({ id, title: name, minutes: Math.ceil(words / WORDS_PER_MINUTE) }))])),
  });
}

/** Builds a plan without keeping it. */
export function newPlan(exam: ExamPageData, guestId: string, inputs: PlanInputs, check: CheckSummary | null, today: string, options?: PlanOptions): PlanRecord {
  const base = { guestId, exam: exam.slug, inputs, check };
  return { ...base, plan: planFor(exam, base, crypto.randomUUID(), today, 1, options) };
}

export function createPlan(exam: ExamPageData, guestId: string, inputs: PlanInputs, check: CheckSummary | null, today: string) {
  const record = newPlan(exam, guestId, inputs, check, today);
  plans.set(record.plan.id, record);
  return record;
}

/** The same id, the next version. A new exam date replaces the inputs' date. */
export function rebuildPlan(exam: ExamPageData, record: PlanRecord, today: string, change: { mode?: PlanMode; examDate?: string }) {
  const inputs = change.examDate ? { ...record.inputs, examDate: change.examDate, noDate: false } : record.inputs;
  const base = { guestId: record.guestId, exam: record.exam, inputs, check: record.check };
  const next: PlanRecord = { ...base, plan: planFor(exam, base, record.plan.id, today, record.plan.version + 1, { mode: change.mode }) };
  plans.set(record.plan.id, next);
  return next;
}
