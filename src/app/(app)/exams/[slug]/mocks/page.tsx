import "@/components/mock-start/mock-start.css";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ListFrame } from "@/components/mock-start/ListFrame";
import { listView, SUBTITLE } from "@/components/mock-start/logic";
import { ListLoading, MockList } from "@/components/mock-start/MockList";
import { NotLoaded } from "@/components/mock-start/NotLoaded";
import type { MockListInput } from "@/components/mock-start/types";
import { resultLcd } from "@/components/result/fonts";
import { getExamPage } from "@/data/exams/pages";
import type { ExamPageData } from "@/data/exams/types";
import { requireAccount } from "@/mocks/learner";
import { getMockList } from "@/mocks/mock-exam/list";

export const metadata: Metadata = { title: "Full mocks | Readyline", robots: { index: false } };
export const instant = false;

async function Loaded({ exam, load }: { exam: ExamPageData; load: Promise<MockListInput> }) {
  const input = await load.catch((error: unknown) => {
    console.error("[mock list]", error);
    return null;
  });
  return input ? <MockList exam={exam} view={listView(input)} /> : <NotLoaded />;
}

/** `?sample=` shows one of the states of src/mocks/mock-exam/list.ts, on a development server only. */
export default async function Page({ params, searchParams }: PageProps<"/exams/[slug]/mocks">) {
  const account = await requireAccount();
  const exam = getExamPage((await params).slug);
  if (!exam) notFound();
  const { sample } = await searchParams;
  return (
    <ListFrame
      className={`mock-start ${resultLcd.variable}`}
      head={
        <>
          <h1 tabIndex={-1} className="mock-start-title">
            Full mocks
          </h1>
          <p className="mock-start-sub">{SUBTITLE}</p>
        </>
      }
      foot={<p className="mock-start-small">Independent. Not affiliated with Salesforce.</p>}
    >
      <Suspense fallback={<ListLoading />}>
        <Loaded exam={exam} load={getMockList(account, exam, typeof sample === "string" ? sample : undefined)} />
      </Suspense>
    </ListFrame>
  );
}
