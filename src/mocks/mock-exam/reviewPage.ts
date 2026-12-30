// The start of both pages that look back at a mock (27).
import "server-only";
import { notFound, redirect } from "next/navigation";
import { getExamPage } from "@/data/exams/pages";
import { requireAccount } from "@/mocks/learner";
import { findReview, type Review } from "./review";

type Params = Promise<{ slug: string; attempt: string }>;

async function find(params: Params) {
  const account = await requireAccount();
  const { slug, attempt } = await params;
  const exam = getExamPage(slug);
  const found = exam && findReview(account, exam, attempt);
  return found ? { exam, found, attempt } : null;
}

/** For the page's title. Null until the mock is finished. */
export async function reviewTitle(params: Params) {
  const result = await find(params);
  return result?.found.isFinished ? { n: result.found.n, exam: result.exam } : null;
}

/** Leaves for the mock while it isn't finished. `review` is null when it couldn't be read. */
export async function openReview(params: Params) {
  const result = await find(params);
  if (!result) notFound();
  const { exam, found, attempt } = result;
  if (!found.isFinished) redirect(found.mockUrl);
  const review = await found.load().catch((error: unknown): Review | null => {
    console.error("[mock review]", error);
    return null;
  });
  return { exam, attempt, n: found.n, label: `${exam.shortName} · Mock ${found.n}`, resultHref: `/exams/${exam.slug}/mocks/${attempt}/result`, review };
}
