// What My plan (22) says in each state. Pure, so tests check the words without a browser.
import { longDate, studyDays } from "@/components/account/logic";
import { movedId, movedLine, pageHref, passedWords, taskView, type HomeExam, type TaskView } from "@/components/home-screen/logic";
import { daysBetween } from "@/components/plan/logic";
import { rangeLabel } from "@/components/plan-preview/format";
import { addDays, shortDate, weekLabel, type Plan } from "@/lib/planBuilder";
import { QUESTION_BANK } from "@/config/questionBank";
import { PLAN_CONFIG } from "@/lib/planConfig";
import { mocksAhead } from "@/lib/planMocks";
import type { PastDay, TrackedDay, TrackedTask } from "@/lib/planProgress";
import type { MyPlanFacts } from "./types";

const WEEK = 7;
type SavedPlan = NonNullable<MyPlanFacts["plan"]>;

const format = (iso: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(Date.parse(iso));
const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;
/** "Thu 21 Jan" */
const rowDate = (iso: string) => shortDate(iso).replace(",", "");

/** "Saturday", or "Thursday 28 January" when that could be another week. */
export function goalDay(from: string, to: string) {
  const weekday = format(to, { weekday: "long" });
  return daysBetween(from, to) < WEEK ? weekday : `${weekday} ${format(to, { day: "numeric", month: "long" })}`;
}

export function pastLine({ date, isRest, isExam, tasks, mock, isPart, movedTo, isRebuilt }: PastDay) {
  const did = [mock && `Mock ${mock.n} · ${mock.right} of ${QUESTION_BANK.questionsPerMock}`, tasks > 0 && plural(tasks, "task")].filter(Boolean).join(" · ");
  if (isPart && movedTo) return `${did ? `${did}. The rest moved` : "Moved"} to ${goalDay(date, movedTo)}`;
  if (isPart && isRebuilt) return did ? `${did}. The rest is back in your plan` : "Back in your plan";
  return did || (isExam ? "Your exam" : isRest ? "Rest" : "Nothing ticked");
}

/** The next thing to do: its section, the mock, or the reviews. */
function nextWords(days: readonly TrackedDay[]) {
  const next = days.flatMap(({ tasks }) => tasks).find(({ type, doneOn }) => !doneOn && type !== "reviews");
  if (!next) return "Reviews are next.";
  return next.type === "mock" ? `Mock ${next.n} is next.` : `${next.section} is next.`;
}

function title({ examDate, isTarget, tracked }: SavedPlan, today: string) {
  if (isTarget) return `Working towards ${format(examDate, { day: "numeric", month: "long" })}.`;
  const left = daysBetween(today, examDate);
  if (left === 0) return "Your exam is today.";
  return `${plural(left, "day")} to go. ${left <= PLAN_CONFIG.reviewOnlyDays ? "Nothing new now." : nextWords(tracked.days)}`;
}

/** One line of a later week: "Practise · 20 Setup questions", "Reviews only". */
const rowWords = ({ name, detail }: TaskView) => (detail.startsWith(name) ? detail.split(",")[0] : `${name} · ${detail}`);

export type WeekTask = TaskView & { /** Reading only: the learner ticks it. */ isByHand: boolean };
const toTask = (task: TrackedTask, exam: HomeExam): WeekTask => ({ ...taskView({ ...task, isDone: task.doneOn !== null }, exam), isByHand: task.type === "read" });

/** A mock day shows the mock's own length, not all the time there is. */
const shownDay = (day: TrackedDay): TrackedDay => ({ ...day, minutes: day.tasks.reduce((sum, { minutes }) => sum + minutes, 0) });

function laterWeeks({ examDate, isTarget, tracked: { days } }: SavedPlan, exam: HomeExam) {
  const lastDays = addDays(examDate, -PLAN_CONFIG.reviewOnlyDays);
  const reviewOnly = days.filter(({ date, rest, isExam }) => date >= lastDays && !rest && !isExam).map(({ date }) => date);
  const mocks = days.flatMap(({ date, tasks }) => tasks.flatMap(({ type, n }) => (type === "mock" ? [{ n: n!, date }] : [])));
  const weeks = [];
  for (let start = WEEK; start < days.length; start += WEEK) {
    const week = days.slice(start, start + WEEK);
    weeks.push({
      range: rangeLabel(week),
      label: weekLabel(week, examDate, isTarget, mocks, reviewOnly),
      days: week.map(({ date, rest, isExam, tasks }) => ({
        date: rowDate(date),
        note: isExam ? (isTarget ? "Your target date" : "Your exam") : rest ? "Rest" : null,
        isExam,
        tasks: tasks.map((task) => taskView({ ...task, isDone: task.doneOn !== null }, exam)).map((task) => ({ ...task, words: rowWords(task) })),
      })),
    });
  }
  return weeks;
}

/** Fewer mocks have a day than are left. Nobody plans another one in the last two days. */
function mockShortfall({ mocksLeft, tracked: { days } }: SavedPlan): Plan["mockShortfall"] {
  const scheduled = mocksAhead(days, PLAN_CONFIG.mocks - mocksLeft).length;
  return scheduled < mocksLeft ? { needed: mocksLeft, scheduled, reason: "" } : undefined;
}

export type MyPlanView = ReturnType<typeof myPlanView>;

export function myPlanView(facts: MyPlanFacts) {
  const { exam, today, timeZone, sample, isFree, hasExamAnswer, plan } = facts;
  const base = { exam: { slug: exam.slug, name: exam.shortName }, today, timeZone, sample, isFree };
  if (!plan) return { ...base, state: "no-plan" as const };

  const { examDate, isTarget, minutes, tracked, weeklyMinutes, mocksLeft } = plan;
  const { days, past, moved } = tracked;
  const isOver = today > examDate;
  const saved = {
    ...base,
    version: plan.version,
    examDate: isTarget ? null : examDate,
    minutes,
    date: isTarget ? "No date yet" : longDate(examDate),
    studyDays: studyDays(minutes),
    done: {
      range: past.length > 0 ? `${format(past.at(-1)!.date, { day: "numeric", month: "long" })} to ${format(past[0].date, { day: "numeric", month: "long" })}` : null,
      rows: past.map((day) => ({ date: rowDate(day.date), line: pastLine(day), isTicked: !day.isPart && (day.tasks > 0 || day.mock !== null) })),
    },
  };
  if (isOver) {
    const isAsked = !isTarget && !hasExamAnswer;
    const words = passedWords(isTarget);
    return {
      ...saved,
      state: "passed" as const,
      title: isAsked ? "How did it go?" : words.title,
      line: isTarget ? null : `Your exam was on ${longDate(examDate)}.`,
      // Without the question there is one thing left to do: another date.
      askHref: isAsked ? pageHref(exam, "exam-day") : null,
      action: words.action,
    };
  }
  const daysToGo = daysBetween(today, examDate);
  const isLastWeek = daysToGo <= WEEK;
  const week = (isLastWeek ? days : days.slice(0, WEEK)).map(shownDay);
  const isQuiet = daysToGo <= PLAN_CONFIG.reviewOnlyDays;
  const shortfall = isFree || isQuiet ? undefined : mockShortfall(plan);
  const timeShort = isQuiet ? null : plan.timeShort;
  return {
    ...saved,
    state: "plan" as const,
    summary: { examDate, isTarget, weeklyMinutes, daysToGo, topSection: "", mocks: [] },
    title: title(plan, today),
    mocksLeft: isFree ? null : mocksLeft,
    moved: moved && { id: movedId(moved), line: movedLine(moved) },
    notice: timeShort || shortfall ? { ...(timeShort ? { timeShort } : {}), ...(shortfall ? { mockShortfall: shortfall } : {}) } : null,
    isLastWeek,
    week,
    tasks: Object.fromEntries(week.map((day) => [day.date, day.tasks.map((task) => toTask(task, exam))])),
    later: isLastWeek ? [] : laterWeeks(plan, exam),
  };
}
