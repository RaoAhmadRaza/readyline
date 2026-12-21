import Link from "next/link";

/** Without a finished check there is nothing to rank, so the plan can't start: send the learner to the check. */
export function PlanGuard({ exam, next }: { exam: string; next: number | null }) {
  const href = next ? `/exams/${exam}/check?q=${next}` : `/exams/${exam}/check`;
  return (
    <section className="plan-card plan-guard" aria-labelledby="plan-guard-title">
      <h2 id="plan-guard-title" className="plan-label">
        Your plan starts from the 10-question check
      </h2>
      <p className="plan-hint">It ranks your sections by marks at risk, so the plan knows where to start.</p>
      <Link href={href} prefetch={false} className="plan-submit">
        {next ? "Continue the check" : "Take the 10-question check"} <span aria-hidden="true">→</span>
      </Link>
    </section>
  );
}
