import type { ExamSource } from "./types";

const SLUG = "b2c-commerce-developer";
const GUIDE = `/exams/${SLUG}/guide`;

export const b2cCommerceDeveloper: ExamSource = {
  slug: SLUG,
  formerSlugs: [],
  cloud: "COMMERCE CLOUD",
  code: "COMM-DEV-101",
  shortName: "B2C Commerce Developer",
  h1: "B2C Commerce Developer practice exam",
  sub: "Answer a real question now. No account. Every option explained, with the official source.",
  chips: ["60 questions", "105 min", "pass 65%"],
  factsCheckedAt: "12 Dec 2026",
  facts: [
    { label: "Official name", value: "Salesforce Certified B2C Commerce Developer" },
    { label: "Scored questions", value: "60" },
    { label: "Unscored questions", value: "5" },
    { label: "Time", value: "105 minutes" },
    { label: "Pass mark", value: "65% (39 of 60)" },
    { label: "Exam fee", value: null },
    { label: "Retake fee", value: null },
    { label: "Where", value: "Onsite test centre or online proctored" },
    { label: "Prerequisite", value: null },
    { label: "Keeping it current", value: "Complete the maintenance module on Trailhead when due" },
  ],
  // TODO confirm: the official exam guide URL.
  factsSource: { url: "https://trailhead.salesforce.com/credentials", checkedAt: "12 Dec 2026" },
  // From Salesforce's help page "Schedule a Salesforce Certification Exam", checked 29 Dec 2026.
  bookingUrl: "https://trailheadacademy.salesforce.com/home",
  sections: [
    { name: "Application development", weight: 53, approx: 32, guideHref: `${GUIDE}/application-development` },
    { name: "Data management using Business Manager", weight: 24, approx: 14, guideHref: `${GUIDE}/data-management` },
    { name: "Work with a B2C site", weight: 12, approx: 7, guideHref: `${GUIDE}/work-with-a-b2c-site` },
    { name: "Setup", weight: 11, approx: 7, guideHref: `${GUIDE}/setup` },
  ],
  sectionsNote:
    "More than half the exam is Application development, much of it reading code. Our guide and practice include code reading.",
  passScore: 39,
  readyScore: 45,
  question1: {
    id: "q_b2c_0142",
    ref: "#B2C-0142",
    version: "1",
    section: "APPLICATION DEVELOPMENT",
    text: "A developer adds a new controller route. Where do they set the cartridge path so the route is found?",
    mode: "single",
    options: [
      { id: "o1", text: "dw.json", isCode: true },
      { id: "o2", text: "Business Manager site settings" },
      { id: "o3", text: "package.json", isCode: true },
      { id: "o4", text: "An ISML template" },
    ],
  },
  guideHref: GUIDE,
  // Same as src/data/products.ts; tests/exam-page.test.mjs keeps them equal.
  price: { amount: 24, currency: "USD", confirmed: false },
  paidAdds: "400 original questions, 3 full mocks, code reading, the ready verdict",
  formerNames: [],
  status: "active",
  seo: {
    title: "B2C Commerce Developer practice exam: free question, every option explained | Readyline",
    titleShort: "B2C Commerce Developer practice exam | Readyline",
    description:
      "Answer a free question now, then a 10-question check that ranks the sections costing you marks. Original questions, official sources, no account.",
  },
  writtenBy: null,
};
