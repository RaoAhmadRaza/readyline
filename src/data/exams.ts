export const exams = [
  {
    slug: "b2c-commerce-developer",
    cloud: "COMMERCE CLOUD",
    name: "B2C Commerce Developer",
    nameLines: ["B2C Commerce", "Developer"],
    meta: "60 q · 105 min · pass 65%",
    lcd: "47/60",
    timer: 6299, // 01:44:59
    reviewsDue: 6,
    card2: "code",
    weakSection: "Setup",
  },
  {
    slug: "agentforce-sales-consultant",
    cloud: "SALES CLOUD",
    name: "Agentforce Sales Consultant",
    nameLines: ["Agentforce", "Sales Consultant"],
    meta: "60 q · 105 min · pass 73%",
    lcd: "51/60",
    timer: 6299,
    reviewsDue: 4,
    card2: "scenario",
    // This exam has no "Setup" section, so the switch names one it does have.
    weakSection: "Data Management",
  },
] as const;

export type Exam = (typeof exams)[number];
