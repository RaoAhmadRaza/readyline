import { DONT_KNOW } from "@/components/exam/deviceState";
import { getExamPage } from "@/data/exams/pages";

/** Question 1 without JavaScript: the form posts here and lands on the prebuilt answer page for that choice. */
export async function POST(request: Request, ctx: RouteContext<"/exams/[slug]/question-1">) {
  const { slug } = await ctx.params;
  const exam = getExamPage(slug);
  if (!exam) return new Response("Unknown exam.", { status: 404 });

  const form = await request.formData().catch(() => null);
  const choice = form?.get("dontKnow") ? DONT_KNOW : form?.get("choice");
  const isKnown = choice === DONT_KNOW || exam.question1.options.some(({ id }) => id === choice);
  // Nothing chosen (or a forged value): back to the question.
  const target = isKnown ? `/exams/${slug}/question-1/${choice}#question-1` : `/exams/${slug}#question-1`;
  return Response.redirect(new URL(target, request.url), 303);
}
