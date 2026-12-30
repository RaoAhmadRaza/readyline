import "@/components/mock-result/mock-result.css";
import type { Metadata } from "next";
import { GapReport } from "@/components/gap-report/GapReport";
import { reportView } from "@/components/gap-report/logic";
import { NotLoaded } from "@/components/mock-result/NotLoaded";
import { openReview, reviewTitle } from "@/mocks/mock-exam/reviewPage";

export const instant = false;

type Props = PageProps<"/exams/[slug]/mocks/[attempt]/result/report">;

/** Browsers use it as the name of the PDF. The score never goes in the title: tabs and history are seen by others. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await reviewTitle(params);
  return found ? { title: `Gap report · ${found.exam.shortName} · Mock ${found.n}`, robots: { index: false, follow: false } } : {};
}

/** Stays open after access has ended: it holds no question. */
export default async function Page({ params }: Props) {
  const { label, resultHref, review } = await openReview(params);
  if (!review) {
    return (
      <main className="mock-result">
        <NotLoaded label={label} />
      </main>
    );
  }
  return <GapReport view={reportView(review.facts, review.lost)} resultHref={resultHref} />;
}
