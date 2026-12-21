// The question-bank linter. /method#checks lists RULES by their labels, so the page can only name checks that run.
// Pure and import-free: node tests run it, and the bank build can too.

export type LintItem = {
  id: string;
  text: string;
  source: { url: string };
  options: { text: string; reason: string; correct?: boolean }[];
};

export type LintRule = { id: string; label: string; check: (items: LintItem[]) => string[] };

const SPREAD_SLACK = 0.1;
const LONGEST_MAX_SHARE = 0.4;
const NEAR_COPY = 0.8;

const words = (text: string) => new Set(text.toLowerCase().match(/[a-z0-9]+/g) ?? []);
const overlap = (a: Set<string>, b: Set<string>) => {
  const shared = [...a].filter((word) => b.has(word)).length;
  return shared / Math.max(1, new Set([...a, ...b]).size);
};
const singleAnswer = (items: LintItem[]) => items.filter(({ options }) => options.filter(({ correct }) => correct).length === 1);

export const RULES: LintRule[] = [
  {
    id: "reasons",
    label: "Every option has a reason.",
    check: (items) => items.filter(({ options }) => options.some(({ reason }) => !reason.trim())).map(({ id }) => `${id}: an option has no reason`),
  },
  {
    id: "source",
    label: "Every question has a source link.",
    check: (items) => items.filter(({ source }) => !/^https:\/\//.test(source.url)).map(({ id }) => `${id}: no source link`),
  },
  {
    id: "spread",
    label: "Right answers are spread evenly across positions. Always picking B must fail.",
    check: (items) => {
      const single = singleAnswer(items);
      const counts = new Map<number, number>();
      for (const { options } of single) {
        const at = options.findIndex(({ correct }) => correct);
        counts.set(at, (counts.get(at) ?? 0) + 1);
      }
      const positions = Math.max(1, ...single.map(({ options }) => options.length));
      const limit = 1 / positions + SPREAD_SLACK;
      return [...counts]
        .filter(([, count]) => count / single.length > limit)
        .map(([at, count]) => `position ${String.fromCharCode(65 + at)} holds ${count} of ${single.length} right answers`);
    },
  },
  {
    id: "longest",
    label: "The right answer is not usually the longest.",
    check: (items) => {
      const single = singleAnswer(items);
      const longest = single.filter(({ options }) => {
        const right = options.find(({ correct }) => correct)!.text.length;
        return options.every(({ text, correct }) => correct || text.length < right);
      }).length;
      return single.length > 0 && longest / single.length > LONGEST_MAX_SHARE
        ? [`the right answer is the longest in ${longest} of ${single.length} questions`]
        : [];
    },
  },
  {
    id: "near-copies",
    label: "No near-copies of another question in our bank.",
    check: (items) => {
      const sets = items.map(({ id, text }) => ({ id, set: words(text) }));
      return sets.flatMap((a, i) => sets.slice(i + 1).filter((b) => overlap(a.set, b.set) >= NEAR_COPY).map((b) => `${a.id} and ${b.id} are near-copies`));
    },
  },
];

export const lint = (items: LintItem[]) => RULES.flatMap(({ id, check }) => check(items).map((problem) => `${id}: ${problem}`));
