import Link from "next/link";
import type { ReactNode } from "react";
import type { Plan } from "@/lib/planBuilder";
import { dayMonth, lcdDate, lcdHours, longDate, shortHours, spokenHours } from "./format";

/** Seven-segment text with its unlit "8" segments behind it. Decorative: the caller gives the spoken value. */
export const LcdText = ({ text }: { text: string }) => (
  <span className="pp-lcd" aria-hidden="true">
    <span className="pp-lcd-ghost">{text.replace(/[^\s]/g, "8")}</span>
    <span className="pp-lcd-ink">{text}</span>
  </span>
);

/** Digits on the LCD with their unit in plain type, like the day cards: seven segments can't draw an N or an M. */
const LcdFact = ({ text }: { text: string }) => (
  <span className="my-plan-fact" aria-hidden="true">
    {text.match(/\d+( [a-z]+)?/gi)?.map((part) => {
      const [digits, unit] = part.split(" ");
      return (
        <span key={part} className="my-plan-fact-part">
          <LcdText text={digits} />
          {unit && <span className="my-plan-fact-unit">{unit}</span>}
        </span>
      );
    })}
  </span>
);

const WEEK = 7;

type SummaryCardProps = {
  plan: Pick<Plan, "examDate" | "isTarget" | "weeklyMinutes" | "daysToGo" | "topSection" | "mocks" | "mockShortfall">;
  examName: string;
  setupHref: string;
  /** The saved plan (22) has a title of its own, the mocks still left (null: none to show) and its own last line. */
  saved?: { title: string; mocksLeft: number | null; foot: ReactNode };
};

export function SummaryCard({ plan, examName, setupHref, saved }: SummaryCardProps) {
  const lead = plan.isTarget ? `${Math.round(plan.daysToGo / WEEK)} weeks.` : `${plan.daysToGo} ${plan.daysToGo === 1 ? "day" : "days"}.`;
  const mocks = plan.mockShortfall ? `${plan.mocks.length} OF ${plan.mockShortfall.needed}` : String(plan.mocks.length);
  const facts = [
    { label: plan.isTarget ? "Target" : "Exam", lcd: saved ? dayMonth(plan.examDate) : lcdDate(plan.examDate), spoken: longDate(plan.examDate) },
    { label: "A week", lcd: saved ? shortHours(plan.weeklyMinutes) : lcdHours(plan.weeklyMinutes), spoken: spokenHours(plan.weeklyMinutes) },
    ...(!saved ? [{ label: "Mocks", lcd: mocks, spoken: mocks.toLowerCase() }]
      : saved.mocksLeft !== null ? [{ label: "Mocks left", lcd: String(saved.mocksLeft), spoken: String(saved.mocksLeft) }]
      : []),
  ];
  return (
    <section className="pp-summary" aria-labelledby="pp-title">
      <p className="pp-eyebrow">Your plan · {examName}</p>
      <h1 id="pp-title" tabIndex={-1} data-home-title={saved && ""} className="pp-h1">
        {saved?.title ?? `${lead} ${plan.topSection} first.`}
      </h1>
      <dl className="pp-facts">
        {facts.map(({ label, lcd, spoken }) => (
          <div key={label} className="pp-fact">
            <dt className="pp-fact-label">{label}</dt>
            <dd className="pp-fact-value">
              {saved ? <LcdFact text={lcd} /> : <LcdText text={lcd} />}
              <span className="sr-only">{spoken}</span>
            </dd>
          </div>
        ))}
      </dl>
      {saved ? (
        saved.foot
      ) : plan.isTarget ? (
        <p className="pp-summary-foot">
          Target: 6 weeks from today. Change it any time.{" "}
          <Link href={setupHref} prefetch={false} className="pp-on-navy-link">
            Set a date
          </Link>
        </p>
      ) : (
        <p className="pp-summary-foot">Weak sections first, reviews on their dates, mocks near the end.</p>
      )}
    </section>
  );
}
