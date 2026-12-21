import type { ExamFaq, ExamSource } from "./types";

const fact = (exam: ExamSource, label: string) => exam.facts.find((row) => row.label === label)?.value;

/** The exam page FAQ, written only from the exam's data and the product rules. Same text on screen and in the JSON-LD. */
export function buildFaq(exam: ExamSource): ExamFaq[] {
  const [largest] = exam.sections;
  const passMark = fact(exam, "Pass mark");
  const unscored = fact(exam, "Unscored questions");

  return [
    {
      q: "Is this official?",
      a: "No. Readyline is independent and not affiliated with Salesforce. Every exam fact on this page links to the official exam guide.",
    },
    {
      q: "Are these real exam questions?",
      a: "No. Every question is original and written from the official documentation. We never use questions remembered from a real exam.",
    },
    {
      q: "How many questions does the exam have?",
      a: `60 scored questions${unscored ? ` and ${unscored} unscored` : ""}, in 105 minutes.`,
    },
    {
      q: "What is the pass mark?",
      a: passMark ? `${passMark.replace(/ \(/, ", which is ").replace(/\)$/, "")} scored questions.` : "See the official exam guide.",
    },
    {
      q: "Which section matters most?",
      a: `${largest.name}, at ${largest.weight}% of the exam (about ${largest.approx} of 60 questions). The check weights its questions the same way.`,
    },
    {
      q: "Do I need an account?",
      a: "No. Question 1 and the 10-question check work without one. We offer a free account when you build your study plan, so the plan is kept.",
    },
    {
      q: "How do you decide I'm ready?",
      a: `Four rules: two mocks in a row at ${exam.readyScore} of 60 or more, both made of questions you have never seen, no section under 60% across both, and the latest mock less than 14 days old.`,
    },
    {
      // TODO confirm: how we ask for results and what we do with them.
      q: "What if I fail after you said ready?",
      a: "We ask for your result and use it to check the rule. Ready is not a guarantee: we never say you will pass.",
    },
    {
      // TODO confirm: the review process after each release.
      q: "How often are questions updated?",
      a: "After each Salesforce release we recheck questions against the updated documentation, and every change is listed on the Updates page.",
    },
    {
      // TODO confirm: the refund rule is still a proposal.
      q: "What is the refund rule?",
      a: "A full refund within 14 days if you started fewer than two mocks.",
    },
  ];
}
