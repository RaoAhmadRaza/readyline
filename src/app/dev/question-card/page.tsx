import { notFound } from "next/navigation";
import { answerKeys } from "@/mocks/answers";
import { codeSample, multiSample, q1 } from "@/mocks/questions";
import { score } from "@/mocks/verdict";
import type { QuestionPublic } from "@/components/question/types";
import { Playground } from "./Playground";

export const metadata = { title: "Question card states (dev)", robots: { index: false } };

/** As a mock would send it: no section name, so nothing gives away what the question tests. */
const mockQuestion: QuestionPublic = {
  id: "q_b2c_0388",
  ref: "#B2C-0388",
  version: "1",
  text: "Shoppers search for “sneakers”, but the products say “trainers”. What should a merchandiser add?",
  mode: "single",
  options: [
    { id: "o1", text: "A search synonym" },
    { id: "o2", text: "A content slot" },
    { id: "o3", text: "A new cartridge" },
    { id: "o4", text: "A second site" },
  ],
};

/** Every state of the question card side by side. Development only: production answers 404. */
export default function QuestionCardPlayground() {
  if (process.env.NODE_ENV === "production") notFound();
  const { key } = answerKeys[q1.id];
  const results = {
    correct: score(q1, key, { selected: ["o2"], dontKnow: false }),
    wrong: score(q1, key, { selected: ["o3"], dontKnow: false }),
    dontKnow: score(q1, key, { selected: [], dontKnow: true }),
  };
  return <Playground q1={q1} multi={multiSample} code={codeSample} mock={mockQuestion} results={results} />;
}
