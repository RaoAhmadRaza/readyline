import "@/components/mock-result/mock-result.css";
import type { Metadata } from "next";
import { sectionSlug } from "@/components/home-screen/logic";
import { AccessEnded } from "@/components/look-back/AccessEnded";
import { arrivalShow, countsOf, filterRows, parseView } from "@/components/look-back/logic";
import { LookBack } from "@/components/look-back/LookBack";
import { dayMonth } from "@/components/mock-result/logic";
import { NotLoaded } from "@/components/mock-result/NotLoaded";
import { openReview, reviewTitle } from "@/mocks/mock-exam/reviewPage";

export const instant = false;

type Props = PageProps<"/exams/[slug]/mocks/[attempt]/result/questions">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await reviewTitle(params);
  return found ? { title: `Mock ${found.n} questions · Readyline`, robots: { index: false, follow: false } } : {};
}

/** No question leaves the server before the mock is finished, and only one comes with its answer. */
export default async function Page({ params, searchParams }: Props) {
  const { exam, attempt, n, label, resultHref, review } = await openReview(params);
  if (!review) {
    return (
      <main className="mock-result">
        <NotLoaded label={label} />
      </main>
    );
  }
  const { rows, endedOn, facts } = review;
  if (endedOn) {
    const ended = dayMonth(endedOn, ""); // always with its year
    return <AccessEnded mock={n} total={rows.length} counts={countsOf(rows)} show={arrivalShow(rows)} resultHref={resultHref} endedOn={ended} />;
  }
  const sections = exam.sections.map((section) => ({ slug: sectionSlug(section), name: section.name }));
  const query = await searchParams;
  const one = (value: string | string[] | undefined) => (typeof value === "string" ? value : null);
  const view = parseView({ show: one(query.show), section: one(query.section), q: one(query.q) }, rows, sections);
  const first = view.q ?? filterRows(rows, view).at(0)?.n;
  return <LookBack key={facts.attempt} attempt={attempt} mock={n} resultHref={resultHref} sections={sections} rows={rows} first={first ? review.question(first) : null} />;
}
