// Which face the exam-day page shows, and its words. Pure, so the tests check them without a browser.
import { practiceHref } from "@/components/home-screen/logic";
import { daysBetween } from "@/components/plan/logic";
import type { ExamPageData } from "@/data/exams/types";
import { addDays, shortDate, type Plan, type PlanDay, type Task } from "@/lib/planBuilder";
import { PLAN_CONFIG } from "@/lib/planConfig";
import { readyAnswer } from "@/lib/ready";
import { latestMocks, sectionStrength, type MockResult } from "@/lib/strength";
import type { DayLine, ExamAnswer, ExamDayView, Fact, Match, NextStep, Outcome } from "./types";

export const ANSWERS: { key: ExamAnswer; label: string }[] = [
  { key: "passed", label: "I passed" },
  { key: "not-this-time", label: "Not this time" },
  { key: "not-yet", label: "I haven't taken it yet" },
];
export const MATCHES: { key: Match; label: string }[] = [
  { key: "yes", label: "Yes" },
  { key: "no", label: "No" },
  { key: "unsure", label: "Not sure" },
];
export const STEPS = ["Check your name matches your ID.", "Choose online or a test centre.", "Pick a time when you are usually awake and calm."];
export const TIPS = ["Answer every question.", "Flag and move on when stuck.", "Use the last minutes for flagged ones."];

/** Moving the date here never moves a booking. */
export const MOVE_NOTE = "Your plan moves with it. A booking doesn't: change that on the official site.";

/** "Exam close": the days in which the plan puts the mocks. */
const CLOSE_DAYS = PLAN_CONFIG.mockWindowDays;
/** The reviews-only days and the one before them. */
const LAST_DAYS = PLAN_CONFIG.reviewOnlyDays + 1;

export const isAnswer = (value: unknown): value is ExamAnswer => ANSWERS.some(({ key }) => key === value);
export const isMatch = (value: unknown): value is Match => MATCHES.some(({ key }) => key === value);
export const newOutcome = (answer: ExamAnswer): Outcome => ({ answer, match: null, mayCount: false, sections: {} });

/** "Sunday 24 January 2027" */
export const longDate = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(Date.parse(iso)).replace(",", "");

export const inDays = (days: number) => (days === 1 ? "Your exam is tomorrow." : `Your exam is in ${days} days.`);

function taskWords({ type, section, topic, questions, dueCount, n }: Task) {
  if (type === "drill") return `${questions} ${section} questions.`;
  if (type === "read") return `Read: ${topic}.`;
  if (type === "mock") return `Mock ${n}.`;
  return dueCount ? `${dueCount} ${dueCount === 1 ? "review" : "reviews"}.` : "Reviews.";
}

function dayWords({ tasks, rest, isExam }: PlanDay, isLast: boolean) {
  if (isExam) return "Your exam.";
  if (rest || tasks.length === 0) return "A rest day.";
  if (tasks.every(({ type }) => type === "reviews")) return isLast ? "Reviews only, nothing new." : "Reviews only.";
  return tasks.map(taskWords).join(" ");
}

/** The end of the plan, from today on: the exam and the three days before it. */
export function lastDays({ days, examDate }: Pick<Plan, "days" | "examDate">, today: string): DayLine[] {
  const from = addDays(examDate, -LAST_DAYS);
  return days
    .filter(({ date }) => date >= from && date >= today)
    .map((day) => ({ date: day.date, day: shortDate(day.date).replace(",", ""), text: dayWords(day, day.date === addDays(examDate, -1)) }));
}

/** The exam's numbers from its data. A fact that isn't confirmed is left out. */
export function examFacts({ facts, passScore }: Pick<ExamPageData, "facts" | "passScore">): Fact[] {
  const value = (label: string) => facts.find((fact) => fact.label === label)?.value;
  const [questions, extra, time, pass] = ["Scored questions", "Unscored questions", "Time", "Pass mark"].map(value);
  const minutes = time?.match(/^(\d+) (minutes)$/);
  const mark = pass?.match(/^\d+%/);
  return [
    questions && { big: questions, small: "questions" },
    extra && { big: extra, small: "extra that don't count" },
    minutes && { big: minutes[1], small: minutes[2] },
    mark && { big: mark[0], small: questions ? `pass mark, ${passScore} of ${questions}` : "pass mark" },
  ].filter((fact) => !!fact);
}

type Exam = Pick<ExamPageData, "slug" | "shortName" | "sections" | "readyScore">;

/** The lowest percentage. In a tie, the section that counts for more: `sections` run from the largest to the smallest. */
export const lowest = (sections: readonly { name: string }[], percent: Record<string, number>) =>
  sections.filter(({ name }) => Object.hasOwn(percent, name)).toSorted((a, b) => percent[a.name] - percent[b.name])[0]?.name ?? null;

/** The weakest section over the latest mocks; without a mock, the one the free check put first. */
function weakestSoFar(exam: Exam, mocks: readonly MockResult[], check: readonly { section: string }[] | null): NextStep {
  const { rows } = sectionStrength(mocks, exam.sections);
  const inMocks = lowest(exam.sections, Object.fromEntries(rows.map(({ section, right, of }) => [section, right / of])));
  const section = inMocks ?? check?.[0]?.section ?? null;
  const from = inMocks ? (latestMocks(mocks).length > 1 ? "mocks" : "mock") : section ? "check" : null;
  return { section, from, href: practiceHref(exam, section ?? undefined) };
}

const WHERE = {
  mocks: "Your weakest section in your last two mocks:",
  mock: "Your weakest section in your last mock:",
  check: "Your weakest section in the free check:",
  sheet: "Your weakest section on your result sheet:",
};
export const whereFrom = (from: NonNullable<NextStep["from"]>) => WHERE[from];

/** The learner's own result sheet, when they filled in any of it, comes before what we measured. */
export function nextStep(soFar: NextStep, sections: readonly { name: string; href: string }[], typed: Outcome["sections"]): NextStep {
  const name = lowest(sections, typed);
  return name === null ? soFar : { section: name, from: "sheet", href: sections.find((section) => section.name === name)!.href };
}

/** "71" → 71, "" → null (left empty), anything else → undefined. */
export function readPercent(text: string): number | null | undefined {
  const digits = text.trim().replace(/\s*%$/, "");
  if (digits === "") return null;
  return /^\d{1,3}$/.test(digits) && Number(digits) <= 100 ? Number(digits) : undefined;
}

export type ExamDayFacts = {
  exam: Exam;
  /** ISO date in the learner's time zone. */
  today: string;
  timeZone: string;
  plan: Pick<Plan, "days" | "examDate" | "isTarget"> | null;
  /** Sections by marks at risk in the free check. */
  check: readonly { section: string }[] | null;
  /** Finished mocks, oldest first. */
  mocks: readonly MockResult[];
  outcome: Outcome | null;
  /** ISO date, while the learner has paid access. */
  accessUntil: string | null;
  sample: string | null;
};

export function examDayView(facts: ExamDayFacts): ExamDayView {
  const { exam, today, timeZone, plan, check, mocks, outcome, accessUntil, sample } = facts;
  const examDate = plan && !plan.isTarget ? plan.examDate : null;
  const base = { examName: exam.shortName, saveTo: { exam: exam.slug, examDate, sample }, today, timeZone };
  if (!plan) return { ...base, face: "no-plan", startHref: `/start?exam=${exam.slug}` };
  if (!examDate) return { ...base, face: "no-date", targetDate: plan.examDate >= today ? longDate(plan.examDate) : null };

  const days = daysBetween(today, examDate);
  const next = weakestSoFar(exam, mocks, check);
  if (days === 0) return { ...base, face: "today" };
  if (days < 0) {
    const sections = exam.sections.map(({ name }) => ({ name, href: practiceHref(exam, name) }));
    return { ...base, face: "after", date: longDate(examDate), outcome, next, sections, accessUntil };
  }
  const list = lastDays(plan, today);
  const isReady = readyAnswer(mocks, exam, today)?.isReady ?? false;
  if (!isReady && days <= CLOSE_DAYS) {
    return { ...base, face: "not-ready", line: inDays(days), date: longDate(examDate), examDate, days: list, practiseHref: next.href };
  }
  return { ...base, face: "before", title: inDays(days), date: longDate(examDate), days: list };
}
