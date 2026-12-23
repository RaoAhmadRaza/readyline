import Link from "next/link";
import { Sky } from "@/components/sky/Sky";
import type { ExamPageData } from "@/data/exams/types";

/** Block 1. Content height only, so question 1 starts above the fold. The H1 is the largest paint: no motion. */
export function TopBand({ exam }: { exam: ExamPageData }) {
  return (
    <section id="top" className="exam-band" aria-labelledby="exam-title">
      <Sky tone="blue" />
      <div className="exam-col">
        <nav aria-label="Breadcrumb">
          <ol className="exam-crumbs">
            <li>
              {/* No prefetch until the exams list (screen 3) exists. */}
              <Link href="/exams" prefetch={false} className="exam-link">
                Exams
              </Link>
            </li>
            <li aria-current="page">{exam.shortName}</li>
          </ol>
        </nav>
        <p className="exam-eyebrow">
          {exam.cloud} · {exam.code}
        </p>
        <h1 id="exam-title" className="exam-h1">
          {exam.h1}
        </h1>
        <p className="exam-sub">{exam.sub}</p>
        <ul className="exam-chips" aria-label="Exam at a glance">
          {exam.chips.map((chip) => (
            <li key={chip}>{chip}</li>
          ))}
        </ul>
        <a href="#facts" className="exam-link exam-checked">
          Exam facts checked against the official guide on {exam.factsCheckedAt}
        </a>
      </div>
    </section>
  );
}
