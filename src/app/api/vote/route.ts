import { voteOptions } from "@/data/products";
import { voteView } from "@/data/vote";

type Body = { option?: unknown; optionId?: unknown; email?: unknown } | null;

const fail = (status: number, error: string) => Response.json({ success: false, error }, { status });

/** Real counts per option. Nothing is stored yet, so there are none and results stay hidden. */
const counts = (): Record<string, number> => ({});

/** Whether results may be shown yet, and the real totals when they may (used by /exams). */
export async function GET() {
  return Response.json({ success: true, ...voteView(counts()) });
}

/**
 * Placeholder until there is a database: it checks the vote and stores nothing.
 * `results` (the figures in products.ts) is kept for the landing card; /exams reads only `showResults` and `totals`.
 * Before launch: store votes, add a rate limit, and save the email with consent instead of answering 501.
 */
export async function POST(request: Request) {
  const body: Body = await request.json().catch(() => null);
  const option = body?.optionId ?? body?.option;
  if (!voteOptions.some(({ id }) => id === option)) return fail(400, "Unknown vote option.");
  if (body?.email !== undefined) return fail(501, "Email sign-up is not connected yet.");
  return Response.json({
    success: true,
    results: voteOptions.map(({ id, pct }) => ({ id, pct })),
    ...voteView(counts()),
  });
}
