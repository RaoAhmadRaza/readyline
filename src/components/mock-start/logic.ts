// The rules and words of the mock list and its start dialog (screen 24). Pure, so node:test checks every state.
import { clockText } from "@/components/mock-exam/logic";
import { ruleTexts } from "@/components/mock-result/logic";
import { daysBetween } from "@/components/plan/logic";
import { PLAN } from "@/config/plan";
import { QUESTION_BANK } from "@/config/questionBank";
import { REFUNDS } from "@/config/refunds";
import { isExamOpen } from "@/data/exams/open";
import type { CardView, FinishedRow, MockListInput, MockListView, StartDialogView } from "./types";

const ORDINALS = ["first", "second", "third"];

export const SUBTITLE = `${QUESTION_BANK.questionsPerMock} new questions, ${PLAN.mockMinutes} minutes, like the real exam.`;

/** "Saturday 16 January", with the year only when it isn't this one. */
export const longDate = (iso: string, today: string) =>
  new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    ...(iso.slice(0, 4) === today.slice(0, 4) ? {} : { year: "numeric" }),
    timeZone: "UTC",
  })
    .format(Date.parse(iso))
    .replaceAll(",", "");

/**
 * One date, or null, for each of `count` mocks. Never matched by the plan's own mock numbers: a rebuilt plan counts from 1
 * again. With more dates left than mocks, the last ones count, so a mock taken early doesn't move the next one.
 */
export function datesFor(plannedDates: readonly string[], today: string, count: number): (string | null)[] {
  const dates = count > 0 ? plannedDates.filter((date) => date >= today).slice(-count) : [];
  return Array.from({ length: count }, (_, i) => dates[i] ?? null);
}

/** Whether starting one more mock ends the refund. Days are calendar days in the learner's time zone. */
export const endsRefund = ({ access, today, started }: Pick<MockListInput, "access" | "today" | "started">) =>
  access !== null && daysBetween(access.paidOn, today) <= REFUNDS.windowDays && started < REFUNDS.mockLimit && started + 1 >= REFUNDS.mockLimit;

export const pillText = (right: number, readyScore: number) =>
  right > readyScore ? "Above the ready line" : right === readyScore ? "On the ready line" : "Below the ready line";

function startDialog(n: number, input: MockListInput): StartDialogView {
  const { lengthSeconds, started } = input;
  const time = lengthSeconds === PLAN.mockMinutes * 60 ? `${PLAN.mockMinutes} minutes.` : `${clockText(lengthSeconds)} with your extra time.`;
  return {
    title: `Ready to start mock ${n}?`,
    points: [
      `${time} The clock keeps running if you close the page.`,
      "No answers or explanations until you finish.",
      "You can flag questions and come back.",
      "Lost connection? Your answers are kept on this device and sent when you're back.",
    ],
    refund: endsRefund(input) ? `This is your ${ORDINALS[started]} mock. Once you start the clock, a refund isn't possible.` : null,
  };
}

function noticeFor({ examDate, finished, today }: MockListInput) {
  if (examDate && daysBetween(today, examDate) === 1) return "Your exam is tomorrow. Rest is worth more than a mock tonight.";
  const last = finished.at(-1);
  return last?.date === today ? `You took mock ${last.n} today. A gap of a day or more gives a fairer result.` : null;
}

function spokenLength(seconds: number) {
  const rest = seconds % 60;
  return `${Math.floor(seconds / 60)} minutes${rest ? ` ${rest} seconds` : ""}`;
}

/** The first that fits: an open mock, an exam without mocks, no access, none left, the next mock. */
function cardFor(input: MockListInput): CardView {
  const { exam, open, access, started, today, plannedDates, lengthSeconds } = input;
  if (open) {
    const href = `/exams/${open.exam.slug}/mocks/${open.attempt}`;
    // The mock finishes itself: it may hold answers that only this device has.
    if (open.secondsLeft <= 0) return { kind: "timeUp", title: `Time's up for mock ${open.n}.`, note: "Your answers are kept.", href };
    const name = open.exam.slug === exam.slug ? "Mock" : `${open.exam.name} mock`;
    return { kind: "running", title: `${name} ${open.n} is running.`, href, secondsLeft: open.secondsLeft, asOf: open.asOf };
  }
  if (!isExamOpen(exam.slug)) return { kind: "notReady", title: "Mocks for this exam aren't ready yet." };
  if (!access) return { kind: "free", href: `/checkout?exam=${exam.slug}` };
  if (started >= QUESTION_BANK.mocks) {
    return {
      kind: "none",
      title: `You've used all ${QUESTION_BANK.mocks} mocks.`,
      note: "Keep practising your weak sections. We'll tell you here when a new one is ready.",
      href: `/exams/${exam.slug}/practice`,
    };
  }
  const n = started + 1;
  const [date] = datesFor(plannedDates, today, QUESTION_BANK.mocks - started);
  const questions = `${QUESTION_BANK.questionsPerMock} questions`;
  return {
    kind: "next",
    n,
    planned: date && `Planned for ${date === today ? "today" : longDate(date, today)}`,
    clock: { shown: clockText(lengthSeconds), questions, spoken: `${questions}, ${spokenLength(lengthSeconds)}` },
    notice: noticeFor(input),
    dialog: startDialog(n, input),
  };
}

export function listView(input: MockListInput): MockListView {
  const { exam, today, finished, access, started, plannedDates } = input;
  const card = cardFor(input);
  const remaining = datesFor(plannedDates, today, Math.max(0, QUESTION_BANK.mocks - started)).map((date, i) => ({ n: started + 1 + i, date }));
  const later = access && isExamOpen(exam.slug) ? remaining.slice(card.kind === "next" ? 1 : 0) : [];
  return {
    card,
    finished: finished
      .map(({ attempt, n, date, right }): FinishedRow => ({
        n,
        date: longDate(date, today),
        right,
        total: QUESTION_BANK.questionsPerMock,
        pill: pillText(right, exam.readyScore),
        href: `/exams/${exam.slug}/mocks/${attempt}/result`,
      }))
      .toReversed(),
    later: later.map(({ n, date }) => `Mock ${n} · ${date ? `planned for ${date === today ? "today" : longDate(date, today)}` : "no date yet"}`),
    rules: Object.values(ruleTexts(exam.readyScore)),
  };
}
