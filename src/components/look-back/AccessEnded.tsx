import "./look-back.css";
import Link from "next/link";
import { Filters } from "./Filters";
import type { Show } from "./logic";

type Props = { mock: number; total: number; counts: Record<Show, number>; show: Show; resultHref: string; endedOn: string };

/** The numbers stay; the questions don't. */
export const AccessEnded = ({ mock, total, counts, show, resultHref, endedOn }: Props) => (
  <main className="look-back">
    <div className="look-back-in">
      <Link href={resultHref} className="look-back-back">
        <span aria-hidden="true">← </span>Back to result
      </Link>
      <h1 className="look-back-title">
        Mock {mock}: all {total} questions
      </h1>
      <Filters view={{ show, section: null }} counts={counts} sections={[]} />
      <p className="look-back-ended">Your access ended on {endedOn}.</p>
      <p className="look-back-small">Independent. Not affiliated with Salesforce.</p>
    </div>
  </main>
);
