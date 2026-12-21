import { notFound } from "next/navigation";
import { answerKeys } from "@/mocks/answers";
import { codeSample, multiSample, q1 } from "@/mocks/questions";
import { score } from "@/mocks/verdict";
import { Playground } from "./Playground";

export const metadata = { title: "Question card states (dev)", robots: { index: false } };

/** Every state of the question card side by side. Development only: production answers 404. */
export default function QuestionCardPlayground() {
  if (process.env.NODE_ENV === "production") notFound();
  const { key } = answerKeys[q1.id];
  const results = {
    correct: score(q1, key, { selected: ["o2"], dontKnow: false }),
    wrong: score(q1, key, { selected: ["o3"], dontKnow: false }),
    dontKnow: score(q1, key, { selected: [], dontKnow: true }),
  };
  return <Playground q1={q1} multi={multiSample} code={codeSample} results={results} />;
}
