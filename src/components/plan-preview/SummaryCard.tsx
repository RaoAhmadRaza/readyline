import Link from "next/link";
import type { Plan } from "@/lib/planBuilder";
import { lcdDate, lcdHours, longDate, spokenHours } from "./format";

/** Seven-segment text with its unlit "8" segments behind it. Decorative: the caller gives the spoken value. */
export const LcdText = ({ text }: { text: string }) => (
  <span className="pp-lcd" aria-hidden="true">
    <span className="pp-lcd-ghost">{text.replace(/[^\s]/g, "8")}</span>
    <span className="pp-lcd-ink">{text}</span>
  </span>
);

const WEEK = 7;

export function SummaryCard({ plan, examName, setupHref }: { plan: Plan; examName: string; setupHref: string }) {
  const lead = plan.isTarget ? `${Math.round(plan.daysToGo / WEEK)} weeks.` : `${plan.daysToGo} ${plan.daysToGo === 1 ? "day" : "days"}.`;
  const mocks = plan.mockShortfall ? `${plan.mocks.length} OF ${plan.mockShortfall.needed}` : String(plan.mocks.length);
  const facts = [
    { label: plan.isTarget ? "Target" : "Exam", lcd: lcdDate(plan.examDate), spoken: longDate(plan.examDate) },
    { label: "A week", lcd: lcdHours(plan.weeklyMinutes), spoken: spokenHours(plan.weeklyMinutes) },
    { label: "Mocks", lcd: mocks, spoken: mocks.toLowerCase() },
  ];
  return (
    <section className="pp-summary" aria-labelledby="pp-title">
      <p className="pp-eyebrow">Your plan · {examName}</p>
      <h1 id="pp-title" tabIndex={-1} className="pp-h1">
        {lead} {plan.topSection} first.
      </h1>
      <dl className="pp-facts">
        {facts.map(({ label, lcd, spoken }) => (
          <div key={label} className="pp-fact">
            <dt className="pp-fact-label">{label}</dt>
            <dd className="pp-fact-value">
              <LcdText text={lcd} />
              <span className="sr-only">{spoken}</span>
            </dd>
          </div>
        ))}
      </dl>
      {plan.isTarget ? (
        <p className="pp-summary-foot">
          Target: 6 weeks from today. Change it any time.{" "}
          <Link href={setupHref} prefetch={false} className="pp-on-navy-link">
            Set a date
          </Link>
        </p>
      ) : (
        <p className="pp-summary-foot">Weak sections first, reviews on their dates, mocks in the final two weeks.</p>
      )}
    </section>
  );
}
