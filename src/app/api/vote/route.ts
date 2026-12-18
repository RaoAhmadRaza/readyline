import { voteOptions } from "@/data/products";

type Body = { option?: unknown; email?: unknown } | null;

const fail = (status: number, error: string) => Response.json({ success: false, error }, { status });

/**
 * Placeholder until there is a database: it checks the vote, stores nothing and returns the figures in products.ts.
 * Before launch: store votes, add a rate limit, and save the email with consent instead of answering 501.
 */
export async function POST(request: Request) {
  const body: Body = await request.json().catch(() => null);
  if (!voteOptions.some(({ id }) => id === body?.option)) return fail(400, "Unknown vote option.");
  if (body?.email !== undefined) return fail(501, "Email sign-up is not connected yet.");
  return Response.json({ success: true, results: voteOptions.map(({ id, pct }) => ({ id, pct })) });
}
