import type { Metadata } from "next";
import Link from "next/link";
import { getExamPage } from "@/data/exams/pages";
import { currentExam, menuLearner, requireAccount } from "@/mocks/learner";
import { Placeholder } from "../Placeholder";

export const metadata: Metadata = { title: "Your home | Readyline", robots: { index: false } };
export const instant = false;

/** Placeholder until screen 30. It says whether the plan of the exam in the menu was saved, so a login can be checked by eye. */
export default async function Page() {
  const account = await requireAccount();
  const { activeExam } = menuLearner(account, await currentExam());
  const exam = getExamPage(activeExam)?.shortName;
  return (
    <Placeholder title="Your home">
      <section id="plan" aria-labelledby="plan-heading">
        <h2 id="plan-heading" className="font-display text-2xl font-extrabold text-navy">
          Your plan
        </h2>
        {Object.hasOwn(account.plans, activeExam) ? (
          <p className="mt-3">Your {exam} plan is saved. The home screen that shows it is still to be built.</p>
        ) : (
          <p className="mt-3">
            No plan yet.{" "}
            <Link href={`/start?exam=${activeExam}`} prefetch={false} className="text-sky underline underline-offset-4">
              Set up your plan
            </Link>
          </p>
        )}
      </section>
    </Placeholder>
  );
}
