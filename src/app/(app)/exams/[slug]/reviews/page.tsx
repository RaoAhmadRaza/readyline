import "@/components/reviews/reviews.css";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { isTab, reviewsView } from "@/components/reviews/logic";
import { Reviews } from "@/components/reviews/Reviews";
import type { ReviewsFacts, Tab } from "@/components/reviews/types";
import { NotLoaded, ReviewsLoading } from "@/components/reviews/Waiting";
import { getExamPage } from "@/data/exams/pages";
import { requireAccount } from "@/mocks/learner";
import { loadReviews } from "@/mocks/reviews/page";

export const metadata: Metadata = { title: "Reviews | Readyline", robots: { index: false } };
export const instant = false;

async function Loaded({ tab, load }: { tab: Tab; load: Promise<ReviewsFacts> }) {
  const facts = await load.catch((error: unknown) => {
    console.error("[reviews]", error);
    return null;
  });
  return facts ? <Reviews view={reviewsView(facts)} firstTab={tab} /> : <NotLoaded />;
}

/** `?tab=` opens one of the three tabs. `?sample=` shows a state of src/mocks/reviews/sample.ts, on a development server only. */
export default async function Page({ params, searchParams }: PageProps<"/exams/[slug]/reviews">) {
  const account = await requireAccount();
  const exam = getExamPage((await params).slug);
  if (!exam) notFound();
  const { tab, sample } = await searchParams;
  return (
    <main className="reviews">
      <div className="reviews-in">
        <Suspense fallback={<ReviewsLoading />}>
          <Loaded tab={isTab(tab) ? tab : "due"} load={loadReviews(account, exam, sample)} />
        </Suspense>
        <p className="reviews-small">Independent. Not affiliated with Salesforce.</p>
      </div>
    </main>
  );
}
