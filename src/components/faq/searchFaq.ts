const QUESTION_POINTS = 3;
const ANSWER_POINTS = 1;
/** Shares of a full point: a half-typed word, and a misspelt one. */
const PREFIX = 0.8;
const TYPO = 0.5;
/** Answers far behind the best one are noise. */
const KEEP_SHARE = 0.5;

const FILLER = new Set("a am an and are as at be by can do does for from get has have how i if im in is it its me my no not of on or our so that the there these they this to us was we what when where which who why will with yes you your".split(" "));

const wordsOf = (text: string) =>
  text
    .toLowerCase()
    .replace(/[’']/g, "")
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length > 1 && !FILLER.has(word));

/** Edits that turn one word into the other. Two swapped letters count as one. */
const distance = (a: string, b: string) => {
  const rows = [Array.from({ length: b.length + 1 }, (_, j) => j)];
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      const isSame = a[i - 1] === b[j - 1];
      const isSwap = i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1];
      row.push(Math.min(rows[i - 1][j] + 1, row[j - 1] + 1, rows[i - 1][j - 1] + (isSame ? 0 : 1), isSwap ? rows[i - 2][j - 2] + 1 : Infinity));
    }
    rows.push(row);
  }
  return rows[a.length][b.length];
};

const likeness = (typed: string, word: string) => {
  if (typed === word) return 1;
  if (word.startsWith(typed) || (word.length > 3 && typed.startsWith(word))) return PREFIX;
  return typed.length > 3 && distance(typed, word) === 1 ? TYPO : 0;
};

const best = (typed: string, words: string[]) => Math.max(0, ...words.map((word) => likeness(typed, word)));

/** Finds the matching questions, best first. Gives undefined when there is nothing to search for yet. */
export const createSearch = (items: readonly { q: string; a: string }[]) => {
  const entries = items.map(({ q, a }) => ({ question: wordsOf(q), answer: wordsOf(a) }));
  return (text: string): number[] | undefined => {
    const typed = wordsOf(text);
    if (typed.length === 0) return undefined;
    const scores = entries.map(({ question, answer }) =>
      typed.reduce((sum, word) => sum + Math.max(best(word, question) * QUESTION_POINTS, best(word, answer) * ANSWER_POINTS), 0),
    );
    const top = Math.max(...scores);
    if (top === 0) return [];
    return scores
      .map((score, index) => ({ score, index }))
      .filter(({ score }) => score >= top * KEEP_SHARE)
      .sort((a, b) => b.score - a.score)
      .map(({ index }) => index);
  };
};

export const matchNotice = (matches: number[] | undefined) => {
  if (!matches) return "";
  if (matches.length === 0) return "No match. You can email us.";
  return matches.length === 1 ? "1 answer matches" : `${matches.length} answers match`;
};
