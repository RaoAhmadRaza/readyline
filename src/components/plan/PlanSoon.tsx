import "./plan.css";
import Link from "next/link";

/** In place of the questions while an exam isn't open: there is nothing to put in a plan yet. */
export const PlanSoon = ({ name, href, label }: { name: string; href: string; label: string }) => (
  <section className="plan-card plan-guard" aria-labelledby="plan-soon-title">
    <h2 id="plan-soon-title" className="plan-label">
      Coming soon
    </h2>
    <p className="plan-hint">The study plan and practice for {name} aren&apos;t ready yet. Question 1 and the 10-question check are free.</p>
    <Link href={href} prefetch={false} className="plan-submit">
      {label}
    </Link>
  </section>
);
