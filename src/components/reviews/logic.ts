// When a missed question comes back, and what the reviews page says. Pure, so the tests check every state without a browser.
import { dayName } from "@/components/home-screen/logic";
import { REVIEWS } from "@/config/reviews";
import { addDays } from "@/lib/planBuilder";
import { PLAN_CONFIG } from "@/lib/planConfig";
import { TABS, type DueView, type Mistake, type MistakesView, type ReviewsFacts, type ReviewsView, type Tab } from "./types";

/** After missed days, the smaller of the two offers. */
export const START_WITH = 5;
/** "Practise these" takes this many. */
export const PRACTISE_AT_ONCE = 10;
const DAYS_AHEAD = 7;

export const isTab = (value: unknown): value is Tab => TABS.some((tab) => tab === value);

// ---------- The schedule

export const dueOn = ({ last, step }: Pick<Mistake, "last" | "step">) => addDays(last, REVIEWS.intervals[step]);
export const isDue = (mistake: Mistake, today: string) => dueOn(mistake) <= today;
const byDate = (a: Mistake, b: Mistake) => (dueOn(a) < dueOn(b) ? -1 : dueOn(a) > dueOn(b) ? 1 : b.missed - a.missed);

/** One answer on `today`. Null: cleared. A right answer before its day says nothing yet, so the day stays. */
export function afterAnswer(mistake: Mistake, isRight: boolean, today: string): Mistake | null {
  if (!isRight) return { ...mistake, missed: mistake.missed + 1, step: REVIEWS.intervals.indexOf(REVIEWS.wrongResetsTo), last: today };
  if (!isDue(mistake, today)) return mistake;
  return mistake.step + 1 < REVIEWS.intervals.length ? { ...mistake, step: mistake.step + 1, last: today } : null;
}

export const dueMistakes = (mistakes: readonly Mistake[], today: string) => mistakes.filter((mistake) => isDue(mistake, today)).toSorted(byDate);
export const reviewMinutes = (count: number) => Math.ceil(count * PLAN_CONFIG.reviewMinutesPerQuestion);

/** Section by section, the next to return first. */
export const inListOrder = ({ sections, mistakes }: Pick<ReviewsFacts, "sections" | "mistakes">) =>
  sections.flatMap(({ name }) => mistakes.filter(({ section }) => section === name).toSorted(byDate));

// ---------- The words

const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;
const format = (iso: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(Date.parse(iso)).replace(",", "");
/** "Sat 16 Jan" */
const shortDay = (iso: string) => format(iso, { weekday: "short", day: "numeric", month: "short" });

function fromWhere(due: readonly Mistake[], sections: ReviewsFacts["sections"]) {
  const names = new Set(due.map(({ section }) => section));
  return names.size === 1 ? [...names][0] : names.size === sections.length ? "all sections" : `${names.size} sections`;
}

function dueView({ exam, today, sections, mistakes }: ReviewsFacts): DueView {
  const due = dueMistakes(mistakes, today);
  const count = due.length;
  const isBehind = due.some((mistake) => dueOn(mistake) < today);
  const days = Array.from({ length: DAYS_AHEAD }, (_, i) => addDays(today, i + 1)).map((date) => ({
    date,
    day: format(date, { weekday: "short" }),
    name: dayName(date),
    count: mistakes.filter((mistake) => dueOn(mistake) === date).length,
  }));
  const next = days.find((day) => day.count > 0);
  const hasChoice = isBehind && count > START_WITH;
  return {
    title: count === 0 ? "Nothing due today." : isBehind ? `${plural(count, "review is", "reviews are")} waiting.` : `${plural(count, "review")} due today.`,
    detail:
      count > 0
        ? hasChoice
          ? `Do them all, or start with ${START_WITH}.`
          : `About ${plural(reviewMinutes(count), "minute")}, from ${fromWhere(due, sections)}.`
        : next
          ? `Next: ${next.count} on ${next.name}.`
          : null,
    starts: count === 0 ? [] : hasChoice ? [{ label: `Start all ${count}` }, { label: `Start with ${START_WITH}`, limit: START_WITH }] : [{ label: "Start reviews" }],
    newHref: `/exams/${exam.slug}/practice`,
    coming: next ? days : null,
    steps: REVIEWS.intervals.map((gap, i) => `${plural(gap, "day")} later${i === REVIEWS.intervals.length - 1 ? ", then it leaves your list" : ""}`),
    wrong: `Get one wrong and it starts again from ${plural(REVIEWS.wrongResetsTo, "day")}.`,
  };
}

function mistakesView(facts: ReviewsFacts): MistakesView {
  const { today, sections, cleared } = facts;
  const rows = inListOrder(facts);
  return {
    title: rows.length === 0 ? "Questions you miss will collect here." : `${plural(rows.length, "question")} you still get wrong`,
    cleared: cleared > 0 ? `${cleared} cleared so far.` : null,
    groups: sections
      .map(({ slug, name }) => ({
        slug,
        name,
        rows: rows
          .filter(({ section }) => section === name)
          .map((mistake) => ({
            id: mistake.id,
            text: mistake.text,
            topic: mistake.topic,
            missed: mistake.missed === 1 ? "Missed once" : `Missed ${mistake.missed} times`,
            isDue: isDue(mistake, today),
            when: isDue(mistake, today) ? "Due today" : `Back on ${shortDay(dueOn(mistake))}`,
          })),
      }))
      .filter((group) => group.rows.length > 0),
    atOnce: PRACTISE_AT_ONCE,
  };
}

export const reviewsView = (facts: ReviewsFacts): ReviewsView => ({
  exam: facts.exam.slug,
  counts: { due: dueMistakes(facts.mistakes, facts.today).length, mistakes: facts.mistakes.length },
  due: dueView(facts),
  mistakes: mistakesView(facts),
  saved: facts.saved
    .toSorted((a, b) => (a.savedAt < b.savedAt ? 1 : -1))
    .map(({ savedOn, ...saved }) => ({ ...saved, detail: `${saved.section} · Saved ${shortDay(savedOn)}${saved.result ? "" : " · Not checked yet"}` })),
});
