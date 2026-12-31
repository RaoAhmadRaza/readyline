// What the mock list (screen 24) is told, and the samples that open each of its states. Server only.
import "server-only";
import type { ListedMock, MockListInput } from "@/components/mock-start/types";
import { getExamPage } from "@/data/exams/pages";
import type { ExamPageData } from "@/data/exams/types";
import { settingsOf } from "@/mocks/account/settings";
import { boughtAccess } from "@/mocks/checkout/orders";
import { sampleMocks } from "@/mocks/home";
import { SAMPLE } from "./bank";
import { mockHistory, SAMPLE_LEARNER, type FinishedMock, type Learner } from "./history";
import { mockLengthMs } from "./logic";
import { hasSample, type MockAttempt } from "./store";

/** Paid access that hasn't ended. */
export function accessOf(account: Learner, exam: string): MockListInput["access"] {
  const access = boughtAccess(account, exam);
  return access && { paidOn: access.paidOn };
}

// Field by field: an attempt holds the 60 questions and the answers.
const toListed = ({ attempt, n, date, right }: FinishedMock): ListedMock => ({ attempt, n, date, right });
const toOpen = ({ id, exam, number, endsAt }: MockAttempt, now: number): MockListInput["open"] => ({
  attempt: id,
  exam: { slug: exam, name: getExamPage(exam)!.shortName },
  n: number,
  secondsLeft: Math.max(0, Math.ceil((endsAt - now) / 1000)),
  asOf: now,
});

function ownList(account: Learner, exam: ExamPageData): MockListInput {
  const { today, examDate, plannedDates, finished, open, started } = mockHistory(account, exam);
  return {
    exam: { slug: exam.slug, name: exam.shortName, readyScore: exam.readyScore },
    today,
    examDate,
    access: accessOf(account, exam.slug),
    finished: finished.map(toListed),
    open: open && toOpen(open, Date.now()),
    started,
    plannedDates,
    lengthSeconds: mockLengthMs(settingsOf(account.id).extraTime) / 1000,
  };
}

// ---- One sample for each state: /exams/b2c-commerce-developer/mocks?sample=<name>, on a development server only ----

const LOADING_MS = 5000;
const SAMPLE_LEFT_S = 48 * 60 + 12;
const holder = globalThis as typeof globalThis & { __rlMockListFailed?: Set<string> };
/** Accounts that already saw "failed" fail. */
const failedOnce = (holder.__rlMockListFailed ??= new Set());

type Sample = Partial<MockListInput> & { wait?: number; fails?: boolean };

function samplesFor(exam: ExamPageData): Record<string, Sample> {
  const [one, two, three] = sampleMocks(exam).map((mock) => toListed({ ...mock, attempt: `sample-${mock.n}` }));
  const scored = (attempt: string, rights: number[]) => sampleMocks(exam, [{ n: 1, date: one.date, rights }]).map((mock) => toListed({ ...mock, attempt }));
  const day: Sample = { today: SAMPLE_LEARNER.today, examDate: SAMPLE_LEARNER.examDate, access: { paidOn: SAMPLE_LEARNER.paidOn }, finished: [one], open: null, started: 1, plannedDates: SAMPLE_LEARNER.plannedDates };
  // "sample" is screen 25's own sample: there is no attempt behind these two.
  const open = (secondsLeft: number): Sample => ({
    ...day,
    started: 2,
    open: { attempt: "sample", exam: { slug: exam.slug, name: exam.shortName }, n: 2, secondsLeft, asOf: Date.now() },
  });
  return {
    first: { ...day, today: one.date, finished: [], started: 0 },
    close: { ...day, today: one.date },
    tomorrow: { ...day, today: "2027-01-23", finished: [one, two], started: 2, plannedDates: [] },
    running: open(SAMPLE_LEFT_S),
    "time-up": open(0),
    free: { ...day, access: null, finished: [], started: 0 },
    ended: { ...day, access: null },
    used: { ...day, today: "2027-01-18", finished: [one, two, three], started: 3 },
    below: { ...day, finished: scored("sample-below", [16, 9, 5, 5]) },
    "on-line": { ...day, finished: scored("sample-1", [25, 10, 4, 6]) },
    "no-refund": { ...day, today: "2027-01-19" },
    "no-plan": { ...day, plannedDates: [] },
    loading: { ...day, wait: LOADING_MS },
    failed: { ...day, fails: true },
  };
}

/** Reading the list never creates, finishes or changes a mock. */
export async function getMockList(account: Learner, exam: ExamPageData, sampleName?: string): Promise<MockListInput> {
  const own = ownList(account, exam);
  const samples = hasSample() && exam.slug === SAMPLE.exam && sampleName ? samplesFor(exam) : {};
  if (!sampleName || !Object.hasOwn(samples, sampleName)) return own;
  const { wait = 0, fails, ...sample } = samples[sampleName];
  await new Promise((resolve) => setTimeout(resolve, wait));
  if (fails && !failedOnce.has(account.id)) {
    failedOnce.add(account.id);
    throw new Error("Sample: the mocks couldn't be read.");
  }
  return { ...own, ...sample };
}
