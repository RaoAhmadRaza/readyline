import Link from "next/link";
import { InfoIcon } from "@/components/question/icons";
import type { ExamPageData } from "@/data/exams/types";
import { Example } from "./Example";
import { RunningCard } from "./RunningCard";
import { StartMock } from "./StartMock";
import type { CardView, FinishedRow, MockListView, NextView } from "./types";

const NextCard = ({ exam, card }: { exam: string; card: NextView }) => (
  <section className="mock-start-card mock-start-next">
    <h2 className="mock-start-card-title">Mock {card.n}</h2>
    {card.planned && <p className="mock-start-planned">{card.planned}</p>}
    <div className="mock-start-time">
      <p className="sr-only">{card.clock.spoken}</p>
      <span className="mock-start-lcd" aria-hidden="true">
        {card.clock.shown}
      </span>
      <span className="mock-start-questions" aria-hidden="true">
        {card.clock.questions}
      </span>
    </div>
    <p className="mock-start-unseen">None of these questions are in practice.</p>
    {card.notice && (
      <p className="mock-start-notice">
        <InfoIcon />
        <span>{card.notice}</span>
      </p>
    )}
    {/* By number: when the next mock changes, the dialog of the old one goes with it. */}
    <StartMock key={card.n} exam={exam} n={card.n} dialog={card.dialog} />
  </section>
);

function FirstCard({ exam, card }: { exam: ExamPageData; card: CardView }) {
  switch (card.kind) {
    case "next":
      return <NextCard exam={exam.slug} card={card} />;
    case "running":
      return <RunningCard title={card.title} href={card.href} secondsLeft={card.secondsLeft} asOf={card.asOf} />;
    case "timeUp":
      return (
        <section className="mock-start-card">
          <h2 className="mock-start-card-title">{card.title}</h2>
          <p className="mock-start-planned">{card.note}</p>
          <Link href={card.href} prefetch={false} className="mock-start-button">
            See result
          </Link>
        </section>
      );
    case "free":
      return <Example exam={exam} href={card.href} />;
    case "notReady":
      return (
        <section className="mock-start-white mock-start-message">
          <h2 className="mock-start-heading">{card.title}</h2>
        </section>
      );
    case "none":
      return (
        <section className="mock-start-white mock-start-message">
          <div>
            <h2 className="mock-start-heading">{card.title}</h2>
            <p className="mock-start-message-note">{card.note}</p>
          </div>
          <Link href={card.href} prefetch={false} className="mock-start-button">
            Choose practice
          </Link>
        </section>
      );
  }
}

const Finished = ({ rows }: { rows: FinishedRow[] }) => (
  <section>
    <h2 className="mock-start-heading">Finished mocks</h2>
    <ul className="mock-start-rows">
      {rows.map(({ n, date, right, total, pill, href }) => (
        <li key={n} className="mock-start-row">
          <h3 className="mock-start-row-name">Mock {n}</h3>
          <p className="mock-start-row-date">{date}</p>
          <p className="mock-start-row-score">
            <span aria-hidden="true">
              {right}/{total}
            </span>
            <span className="sr-only">
              {right} of {total}
            </span>
          </p>
          <p className="mock-start-pill mock-start-row-pill">{pill}</p>
          <Link href={href} prefetch={false} className="mock-start-link mock-start-row-link">
            See result<span className="sr-only"> for mock {n}</span>
          </Link>
        </li>
      ))}
    </ul>
  </section>
);

export function MockList({ exam, view }: { exam: ExamPageData; view: MockListView }) {
  const { card, finished, later, rules } = view;
  return (
    <>
      <FirstCard exam={exam} card={card} />
      <div className="mock-start-rest">
        {(finished.length > 0 || later.length > 0) && (
          <div className="mock-start-lists">
            {finished.length > 0 && <Finished rows={finished} />}
            {later.length > 0 && (
              <section>
                <h2 className="mock-start-heading">Later mocks</h2>
                <ul className="mock-start-rows">
                  {later.map((line) => (
                    <li key={line} className="mock-start-later">
                      {line}
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}
        <section className="mock-start-white mock-start-ready">
          <h2 className="mock-start-ready-title">What makes you ready</h2>
          <ul className="mock-start-points mock-start-rules">
            {rules.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
          <Link href="/method#ready" prefetch={false} className="mock-start-link">
            How we decide →
          </Link>
        </section>
      </div>
    </>
  );
}

/** The usual sizes, so little moves when the mocks arrive. */
export const ListLoading = () => (
  <div role="status">
    <span className="sr-only">Loading your mocks</span>
    <div className="mock-start-shape mock-start-shape-card" />
    <div className="mock-start-rest">
      <div className="mock-start-shape mock-start-shape-row" />
      <div className="mock-start-shape mock-start-shape-ready" />
    </div>
  </div>
);
