// Which questions the look-back page lists, and its address. Pure, so the server and the tests use the same rules.
import type { AnswerState, ReviewRow, ReviewSection } from "./types";

export const SHOWS = ["all", "wrong", "blank", "flagged"] as const;
export type Show = (typeof SHOWS)[number];

/** `q` is null until the learner opens a question: phones then show the list, and wide screens its first question. */
export type View = { show: Show; section: string | null; q: number | null };
export type Query = Partial<Record<"show" | "section" | "q", string | null>>;

const matches = (row: ReviewRow, show: Show) => show === "all" || (show === "flagged" ? row.isFlagged : row.state === show);

export const filterRows = (rows: readonly ReviewRow[], { show, section }: Pick<View, "show" | "section">) =>
  rows.filter((row) => (section === null || row.section === section) && matches(row, show));

/** Each button's number says how many rows it opens, so it follows the chosen section. */
export const countsOf = (rows: readonly ReviewRow[], section: string | null = null) =>
  Object.fromEntries(SHOWS.map((show) => [show, filterRows(rows, { show, section }).length])) as Record<Show, number>;

/** What the page opens on. */
export function arrivalShow(rows: readonly ReviewRow[]): Show {
  const { wrong, blank } = countsOf(rows);
  return wrong > 0 ? "wrong" : blank > 0 ? "blank" : "all";
}

/** Unknown values are ignored. A question outside the filter, from a shared or an old link, opens in the whole list. */
export function parseView(query: Query, rows: readonly ReviewRow[], sections: readonly ReviewSection[]): View {
  const show = SHOWS.find((name) => name === query.show) ?? arrivalShow(rows);
  const section = sections.find(({ slug }) => slug === query.section)?.slug ?? null;
  const q = rows.find(({ n }) => String(n) === query.q)?.n ?? null;
  const isListed = q === null || filterRows(rows, { show, section }).some(({ n }) => n === q);
  return isListed ? { show, section, q } : { show: "all", section: null, q };
}

/** The address, without what the page would open on anyway. */
export function viewQuery({ show, section, q }: View, rows: readonly ReviewRow[]) {
  const query = new URLSearchParams({
    ...(show === arrivalShow(rows) ? {} : { show }),
    ...(section === null ? {} : { section }),
    ...(q === null ? {} : { q: String(q) }),
  });
  return query.size > 0 ? `?${query}` : "";
}

/** The open question stays open when the new filter has it. */
export function changeFilter(view: View, change: Partial<Pick<View, "show" | "section">>, rows: readonly ReviewRow[]): View {
  const next = { ...view, ...change };
  return filterRows(rows, next).some(({ n }) => n === view.q) ? next : { ...next, q: null };
}

export const SHOW_NAMES: Record<Show, string> = { all: "All", wrong: "Wrong", blank: "Blank", flagged: "Flagged" };

/** "2 of 10 wrong" */
export const placeWords = (index: number, count: number, show: Show) => `${index + 1} of ${count}${show === "all" ? "" : ` ${show}`}`;

export const questionTitle = (n: number, total: number) => `Question ${n} of ${total}`;
export const stateWords = (state: AnswerState, isFlagged = false) => `${state}${isFlagged ? ", flagged" : ""}`;
export const countWords = (count: number) => `${count} ${count === 1 ? "question" : "questions"}`;
/** "No wrong questions in Setup." */
export const emptyWords = (show: Show, section?: string) => `No ${show === "all" ? "" : `${show} `}questions${section ? ` in ${section}` : ""}.`;
