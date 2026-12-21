import type { Plan } from "@/lib/planBuilder";

/** Weeks 2..N as plain lines: they read faster than a chart. Skipped when the exam is a week away or less. */
export function RestSummary({ weeks }: { weeks: Plan["weekSummaries"] }) {
  if (!weeks.length) return null;
  return (
    <section className="pp-rest" aria-labelledby="pp-rest-title">
      <h2 id="pp-rest-title" className="pp-h2">
        Weeks 2–{weeks.at(-1)?.week}
      </h2>
      <ul className="pp-rest-list">
        {weeks.map(({ week, label }) => (
          <li key={week}>
            <b>Week {week}</b> · {label}
          </li>
        ))}
      </ul>
    </section>
  );
}
