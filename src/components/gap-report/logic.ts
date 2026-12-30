// What the gap report says. The answer, the score and the rules are the result page's own; this file adds the marks lost
// and what to do next. Pure. No question, option or answer ever comes in here.
import { dayMonth, resultView, type ResultFacts, type RuleView } from "@/components/mock-result/logic";
import { sectionSlug } from "@/components/home-screen/logic";
import { SITE } from "@/config/site";

type Topic = { id: string; title: string; place: number };
/** One lost mark: the section it was in, and its topic when the guide has one. */
export type LostMark = { section: string; topic: Topic | null };

/** `section` is null when the row is a whole section. */
export type NextStep = { title: string; section: string | null; guide: string; href: string; practice: string };
export type SectionLine = { name: string; score: string; pct: number; isUnder: boolean; lost: string };

export type ReportView = {
  label: string;
  title: string;
  score: string;
  sections: SectionLine[];
  next: NextStep[];
  rules: RuleView[];
  website: string;
  printedOn: string;
};

const MAX_STEPS = 3;

/** ponytail: sample numbers until the practice bank exists. Then count the questions of each topic. */
const practiceCount = (section: string) => (section === "setup" ? 11 : 12);

const fullDate = (iso: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(Date.parse(iso));

function countBy<T>(items: readonly T[], keyOf: (item: T) => string) {
  const counts = new Map<string, { item: T; count: number }>();
  for (const item of items) counts.set(keyOf(item), { item, count: (counts.get(keyOf(item))?.count ?? 0) + 1 });
  return [...counts.values()];
}

/** Topics of a section under the minimum first, then the most marks lost, then the guide's order. Sections fill what is left. */
export function whatNext(lost: readonly LostMark[], underMinimum: ReadonlySet<string>): { section: string; topic: Topic | null }[] {
  const isUnder = (section: string) => Number(underMinimum.has(section));
  const topics = countBy(lost.filter(({ topic }) => topic), ({ topic }) => topic!.id).toSorted(
    (a, b) => isUnder(b.item.section) - isUnder(a.item.section) || b.count - a.count || a.item.topic!.place - b.item.topic!.place,
  );
  const sections = countBy(lost.filter(({ topic }) => !topic), ({ section }) => section).toSorted((a, b) => b.count - a.count);
  return [...topics, ...sections].slice(0, MAX_STEPS).map(({ item }) => item);
}

export function reportView(facts: ResultFacts, lost: readonly LostMark[]): ReportView {
  const view = resultView(facts);
  const shown = facts.mocks.at(-1)!;
  const underMinimum = new Set(view.sections.filter(({ isUnder }) => isUnder).map(({ name }) => name));
  return {
    label: `Gap report · ${view.label} · ${fullDate(shown.date)}`,
    title: view.title.join(" "),
    score: `${view.score.right} of ${view.score.total}. ${view.score.words}`,
    sections: view.sections.map(({ name, pct, isUnder }) => {
      const { right, of } = shown.sections[name];
      return { name, pct, isUnder, score: `${right} of ${of}`, lost: `${of - right} ${of - right === 1 ? "mark" : "marks"} lost` };
    }),
    next: whatNext(lost, underMinimum).map(({ section, topic }) => {
      const found = facts.exam.sections.find(({ name }) => name === section)!;
      return {
        title: topic?.title ?? section,
        section: topic ? section : null,
        guide: section,
        href: topic ? `${found.guideHref}#${topic.id}` : found.guideHref,
        practice: `${practiceCount(sectionSlug(found))} practice questions`,
      };
    }),
    // A printed page is read later, when "Today" is no longer true.
    rules: view.rules.map((rule) => (rule.key === "fresh" ? { ...rule, proof: dayMonth(shown.date, facts.today) } : rule)),
    // No web address is decided yet, so it follows the support address.
    website: SITE.supportEmail.split("@")[1],
    printedOn: fullDate(facts.today),
  };
}
