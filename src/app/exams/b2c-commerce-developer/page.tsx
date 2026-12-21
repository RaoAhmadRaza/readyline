import type { Metadata } from "next";
import { SavedToast } from "@/components/check/SavedToast";
import { TryQuestionOne } from "@/components/question/TryQuestionOne";
import { q1 } from "@/mocks/questions";

// Only this exam has a question 1 so far. Screen 2 (the full exam page) wraps this and moves it to /exams/[exam].
export const metadata: Metadata = {
  title: "Try question 1: B2C Commerce Developer practice | Readyline",
  description: "Answer a free practice question with no sign-up, then see why every option is right or wrong.",
};

export default function B2cExamPage() {
  return (
    <main>
      <TryQuestionOne exam="B2C Commerce Developer" question={q1} checkHref="/exams/b2c-commerce-developer/check" />
      <SavedToast />
    </main>
  );
}
