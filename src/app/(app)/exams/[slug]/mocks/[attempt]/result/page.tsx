import "@/components/mock-result/mock-result.css";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { Counting } from "@/components/mock-result/Counting";
import { Intro } from "@/components/mock-result/Intro";
import { resultView, type ResultFacts } from "@/components/mock-result/logic";
import { MockResult } from "@/components/mock-result/MockResult";
import { NotLoaded } from "@/components/mock-result/NotLoaded";
import { resultLcd } from "@/components/result/fonts";
import { getExamPage } from "@/data/exams/pages";
import { requireAccount } from "@/mocks/learner";
import { findResult } from "@/mocks/mock-exam/results";

export const instant = false;

type Props = PageProps<"/exams/[slug]/mocks/[attempt]/result">;

async function find(params: Props["params"]) {
  const account = await requireAccount();
  const { slug, attempt } = await params;
  const exam = getExamPage(slug);
  const found = exam && findResult(account, exam, attempt);
  return found ? { exam, found } : null;
}

/** The score never goes in the title: tabs and history are seen by others. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const result = await find(params);
  return result?.found.isFinished ? { title: `Mock ${result.found.n} result · Readyline`, robots: { index: false, follow: false } } : {};
}

async function Loaded({ load, label }: { load: () => Promise<ResultFacts>; label: string }) {
  const facts = await load().catch((error: unknown) => {
    console.error("[mock result]", error);
    return null;
  });
  if (!facts) return <NotLoaded label={label} />;
  return (
    <Intro attempt={facts.attempt}>
      <MockResult view={resultView(facts)} />
    </Intro>
  );
}

/** Nothing about the score leaves the server before the mock is finished. */
export default async function Page({ params }: Props) {
  const result = await find(params);
  if (!result) notFound();
  const { exam, found } = result;
  if (!found.isFinished) redirect(found.mockUrl);
  const label = `${exam.shortName} · Mock ${found.n}`;
  return (
    <main className={`mock-result ${resultLcd.variable}`}>
      <Suspense fallback={<Counting label={label} />}>
        <Loaded load={found.load} label={label} />
      </Suspense>
    </main>
  );
}
