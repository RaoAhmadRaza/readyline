// The "Which exam next?" vote. Options live in products.ts (voteOptions), shared with the landing card.

/** Percentages stay hidden until this many votes exist in total, so a handful of votes never looks like a trend. */
export const VOTE_RESULTS_MIN = Number(process.env.VOTE_RESULTS_MIN ?? 50);

export type VoteView = { showResults: boolean; totals?: { id: string; pct: number }[] };

/** What the page may show, given real vote counts per option. */
export function voteView(counts: Record<string, number>, min = VOTE_RESULTS_MIN): VoteView {
  const total = Object.values(counts).reduce((sum, n) => sum + n, 0);
  if (total < min || total === 0) return { showResults: false };
  return { showResults: true, totals: Object.entries(counts).map(([id, n]) => ({ id, pct: Math.round((n / total) * 100) })) };
}

/** The server's answer is untrusted: anything malformed means "no results to show". */
export function parseVoteView(body: unknown): VoteView {
  const { showResults, totals } = (body ?? {}) as { showResults?: unknown; totals?: unknown };
  if (showResults !== true || !Array.isArray(totals)) return { showResults: false };
  const valid = totals.filter(
    (row): row is { id: string; pct: number } => typeof row?.id === "string" && Number.isFinite(row?.pct) && row.pct >= 0 && row.pct <= 100,
  );
  return valid.length ? { showResults: true, totals: valid } : { showResults: false };
}
