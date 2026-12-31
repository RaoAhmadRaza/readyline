// What a new exam date or other study days would move, in words, before the learner saves them (screens 22 and 23).
// Pure, so tests and the server share it.
import { addDays, shortDate, type Plan } from "./planBuilder";
import { PLAN_CONFIG } from "./planConfig";

export type PlanChange = { text: string; isWarning?: true };
type Compared = Pick<Plan, "mocks" | "days" | "examDate" | "isTarget">;

const part = (iso: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(Date.parse(iso));
const dayName = (iso: string) => `${part(iso, { weekday: "short" })} ${part(iso, { day: "numeric" })}`;
/** "Sun 17 January" */
const dayAndMonth = (iso: string) => `${dayName(iso)} ${part(iso, { month: "long" })}`;
/** "Sat 16" when the other date in the sentence names the same month, else "Sat 30 January". */
const shortened = (iso: string, other: string) => (iso.slice(0, 7) === other.slice(0, 7) ? dayName(iso) : dayAndMonth(iso));
const joined = (words: string[]) => (words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`);

function mockChanges(before: Compared, after: Compared): PlanChange[] {
  const was = new Map(before.mocks.map(({ n, date }) => [n, date]));
  const is = new Map(after.mocks.map(({ n, date }) => [n, date]));
  const moves = after.mocks.flatMap(({ n, date }): PlanChange[] => {
    const from = was.get(n);
    if (from === date) return [];
    return [{ text: from ? `Mock ${n} moves from ${shortened(from, date)} to ${dayAndMonth(date)}.` : `Mock ${n} now fits on ${dayAndMonth(date)}.` }];
  });
  const gone = before.mocks.filter(({ n }) => !is.has(n)).map(({ n }) => String(n));
  if (gone.length === 0) return moves;
  const which = gone.length === 1 ? `Mock ${gone[0]} no longer fits.` : `Mocks ${joined(gone)} no longer fit.`;
  return [...moves, { text: `${which} Full mocks need ${PLAN_CONFIG.mockMinutes} minutes in one sitting.`, isWarning: true }];
}

/** The last study days before the exam, which hold nothing new. */
const reviewDays = ({ days, examDate }: Compared) =>
  days.filter(({ date, rest, isExam }) => date >= addDays(examDate, -PLAN_CONFIG.reviewOnlyDays) && !rest && !isExam).map(({ date }) => date);

function reviewChange(before: Compared, after: Compared): PlanChange[] {
  const dates = reviewDays(after);
  if (dates.length === 0 || dates.join() === reviewDays(before).join()) return [];
  const names = dates.map((date, i) => (i === dates.length - 1 ? dayAndMonth(date) : shortened(date, dates.at(-1)!)));
  return [{ text: `Reviews only on ${joined(names)}.` }];
}

/** `before` holds only the mocks still to take. */
export function planChanges(before: Compared, after: Compared): PlanChange[] {
  const target: PlanChange[] = after.isTarget && !(before.isTarget && before.examDate === after.examDate) ? [{ text: `Your plan works towards ${shortDate(after.examDate)}.` }] : [];
  const changes = [...target, ...mockChanges(before, after), ...reviewChange(before, after)];
  return changes.length > 0 ? changes : [{ text: "Your mocks and reviews-only days stay where they are." }];
}
