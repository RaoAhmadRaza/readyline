import { answerKeys } from "@/mocks/answers";
import { guideAnswerKeys } from "@/mocks/guideChecks";
import { score, validateBody } from "@/mocks/verdict";

/**
 * Mock checker backed by the sample questions. The real backend replaces answerKeys with a database lookup
 * that also knows the order this learner saw; the response shape (CheckResult) stays the same.
 */
export async function POST(request: Request, ctx: RouteContext<"/api/questions/[id]/check">) {
  const { id } = await ctx.params;
  const entry = answerKeys[id] ?? guideAnswerKeys[id];
  if (!entry) return Response.json({ error: "Unknown question." }, { status: 404 });
  const body: unknown = await request.json().catch(() => null);
  const error = validateBody(entry.question, body);
  if (error) return Response.json({ error }, { status: 400 });
  return Response.json(score(entry.question, entry.key, body as { selected: string[]; dontKnow: boolean }));
}
