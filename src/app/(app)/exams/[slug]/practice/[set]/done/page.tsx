import "@/components/practice-done/practice-done.css";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Look } from "@/components/look/Look";
import { doneView } from "@/components/practice-done/logic";
import { PracticeDone } from "@/components/practice-done/PracticeDone";
import type { DoneFacts } from "@/components/practice-done/types";
import { Counting, NotLoaded } from "@/components/practice-done/Waiting";
import { resultLcd } from "@/components/result/fonts";
import { getExamPage } from "@/data/exams/pages";
import { requireAccount } from "@/mocks/learner";
import { loadDone } from "@/mocks/practice/done";
import { getSet } from "@/mocks/practice/store";

export const instant = false;

/** The score never goes in the title: tabs and history are seen by others. */
export const metadata: Metadata = { title: "End of set · Practice · Readyline", robots: { index: false, follow: false } };

async function Loaded({ set, load }: { set: string; load: () => Promise<DoneFacts> }) {
  const facts = await load().catch((error: unknown) => {
    console.error("[practice done]", error);
    return null;
  });
  return facts ? <PracticeDone set={set} view={doneView(facts)} /> : <NotLoaded />;
}

/** The server decides what may be shown: a set in exam style gives nothing away before it is finished. */
export default async function Page({ params }: PageProps<"/exams/[slug]/practice/[set]/done">) {
  const account = await requireAccount();
  const { slug, set: id } = await params;
  const exam = getExamPage(slug);
  const set = getSet(id, account.id);
  if (!exam || set?.exam !== slug) notFound();
  return (
    <>
      <Look />
      <main className={`practice-done ${resultLcd.variable}`}>
        <Suspense fallback={<Counting />}>
          <Loaded set={id} load={() => loadDone(set, account, exam)} />
        </Suspense>
      </main>
    </>
  );
}
