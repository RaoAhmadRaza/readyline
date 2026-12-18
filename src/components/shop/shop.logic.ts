export const FILTERS = [
  { id: "all", label: "All" },
  { id: "commerce", label: "Commerce Cloud" },
  { id: "sales", label: "Sales Cloud" },
] as const;

export type Filter = (typeof FILTERS)[number]["id"];

export const parseFilter = (search: string): Filter => {
  const wanted = new URLSearchParams(search).get("guides");
  return FILTERS.find(({ id }) => id === wanted)?.id ?? "all";
};

/** Where the track may rest: at each card's start, but never past its end. */
export const snapPoints = (starts: number[], overflow: number) => [...new Set(starts.map((start) => 0 - Math.min(start, overflow) || 0))];

/** Index of the stop closest to `x`. */
export const nearest = (points: number[], x: number) =>
  points.reduce((best, point, i) => (Math.abs(point - x) < Math.abs(points[best] - x) ? i : best), 0);

const SWIPE_PX = 40;

/** Where a drag ends: the stop nearest to where it would land, but at least one card along after a deliberate swipe. */
export const restingIndex = (points: number[], { from, x, landing }: { from: number; x: number; landing: number }) => {
  const index = nearest(points, landing);
  const moved = x - points[from];
  if (index !== from || Math.abs(moved) < SWIPE_PX) return index;
  return Math.min(points.length - 1, Math.max(0, from - Math.sign(moved)));
};

const TOP_BAR = 70; // % of the row that the leading option fills

export const barWidths = (percentages: number[]) => {
  const top = Math.max(...percentages);
  return percentages.map((pct) => (top > 0 ? (pct / top) * TOP_BAR : 0));
};

type Option = { id: string; label: string; pct: number };

/** Server results, or undefined when any option is missing or not a number. */
export const parseResults = (body: unknown, options: Option[]): Option[] | undefined => {
  const results = (body as { results?: unknown } | null)?.results;
  if (!Array.isArray(results)) return undefined;
  const merged = options.map((option) => ({ ...option, pct: results.find((result) => result?.id === option.id)?.pct }));
  return merged.every(({ pct }) => Number.isFinite(pct)) ? merged : undefined;
};
