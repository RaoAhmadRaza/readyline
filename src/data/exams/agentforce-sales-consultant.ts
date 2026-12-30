import type { ExamSource } from "./types";

const SLUG = "agentforce-sales-consultant";
const GUIDE = `/exams/${SLUG}/guide`;

export const agentforceSalesConsultant: ExamSource = {
  slug: SLUG,
  formerSlugs: [],
  cloud: "SALES CLOUD",
  code: "SALES-CON-201",
  shortName: "Agentforce Sales Consultant",
  h1: "Agentforce Sales Consultant practice exam",
  sub: "Answer a real question now. No account. Every option explained, with the official source.",
  chips: ["60 questions", "105 min", "pass 73%"],
  factsCheckedAt: "12 Dec 2026",
  // Every fact not listed in the product spec stays null until checked against the official guide.
  facts: [
    { label: "Official name", value: null },
    { label: "Scored questions", value: "60" },
    { label: "Unscored questions", value: "up to 5" },
    { label: "Time", value: "105 minutes" },
    { label: "Pass mark", value: "73% (44 of 60)" },
    { label: "Exam fee", value: null },
    { label: "Retake fee", value: null },
    { label: "Where", value: null },
    { label: "Prerequisite", value: null },
    { label: "Keeping it current", value: null },
  ],
  // TODO confirm: the official exam guide URL.
  factsSource: { url: "https://trailhead.salesforce.com/credentials", checkedAt: "12 Dec 2026" },
  // From Salesforce's help page "Schedule a Salesforce Certification Exam", checked 29 Dec 2026.
  bookingUrl: "https://trailheadacademy.salesforce.com/home",
  // No section page is written yet, so all link to the overview. tests/guide-links.test.mjs says when to change one.
  sections: [
    { name: "Consulting and implementation strategies", weight: 25, approx: 15, guideHref: GUIDE },
    { name: "Practical application", weight: 24, approx: 14, guideHref: GUIDE },
    { name: "Sales lifecycle", weight: 20, approx: 12, guideHref: GUIDE },
    { name: "Data management", weight: 18, approx: 11, guideHref: GUIDE },
    { name: "Predictive and generative AI", weight: 13, approx: 8, guideHref: GUIDE },
  ],
  passScore: 44,
  readyScore: 50,
  // DRAFT: a stub so the page builds. Replace with a written and checked question before launch.
  question1: {
    draft: true,
    id: "q_sales_0001",
    ref: "#SAL-0001",
    version: "1",
    section: "CONSULTING AND IMPLEMENTATION STRATEGIES",
    text: "A sales team wants reps to log calls in fewer clicks. What should the consultant do first?",
    mode: "single",
    options: [
      { id: "s1", text: "Turn on activity capture for every user" },
      { id: "s2", text: "Build a custom page layout for calls" },
      { id: "s3", text: "Map today's call-logging steps with the reps" },
      { id: "s4", text: "Write automation that creates a task after each call" },
    ],
  },
  guideHref: GUIDE,
  // Same as src/data/products.ts; tests/exam-page.test.mjs keeps them equal.
  price: { amount: 24, currency: "USD", confirmed: false },
  paidAdds: "400 original questions, 3 full mocks, scenario practice, the ready verdict",
  formerNames: [],
  status: "active",
  seo: {
    title: "Agentforce Sales Consultant practice exam: free question, every option explained | Readyline",
    titleShort: "Agentforce Sales Consultant practice exam | Readyline",
    description:
      "Answer a free question now, then a 10-question check that ranks the sections costing you marks. Original questions, official sources, no account.",
  },
  writtenBy: null,
};
