export const TICKER_TERMS = ["SFRA", "ISML", "CARTRIDGES", "BUSINESS MANAGER", "SCAPI", "PAGE DESIGNER", "AGENTFORCE", "RELEASE-CHECKED"];

/** Question 1. Exactly one option is right, and every option carries its reason. */
export const question = {
  text: "Where do you set the cartridge path for a site?",
  options: [
    { label: "dw.json", reason: "Holds upload settings, not the site path." },
    { label: "Business Manager site settings", reason: "Administration › Sites › Manage Sites.", isCorrect: true },
    { label: "package.json", reason: "Build config only." },
    { label: "An ISML template", reason: "Templates render pages." },
  ] as { label: string; reason: string; isCorrect?: boolean }[],
  checkedOn: "12 Dec 2026",
};

export const CORRECT_INDEX = question.options.findIndex((option) => option.isCorrect);

export type RankMode = "percent" | "points";

/** Share of correct answers is in whole percent, so the sums below stay exact. */
export const examSections = [
  { id: "app", name: "Application development", shortName: "App dev", questions: 32, correct: 70 },
  { id: "setup", name: "Setup", shortName: "Setup", questions: 7, correct: 40 },
  { id: "data", name: "Data management", shortName: "Data management", questions: 14, correct: 80 },
  { id: "site", name: "Working with a site", shortName: "Working with a site", questions: 7, correct: 85 },
] as const;

export type ExamSection = (typeof examSections)[number];

export const percentMissed = ({ correct }: ExamSection) => 100 - correct;
export const pointsAtRisk = (section: ExamSection) => Math.round((section.questions * percentMissed(section)) / 100);

/** Biggest loss first. */
export const rankSections = (mode: RankMode) => {
  const lossOf = mode === "points" ? pointsAtRisk : percentMissed;
  return [...examSections].sort((a, b) => lossOf(b) - lossOf(a));
};

/** Three display cells. "!" is DSEG7's full-width blank. */
export const lcdText = (section: ExamSection, mode: RankMode) =>
  mode === "points" ? `-${pointsAtRisk(section)}`.padStart(3, "!") : `${percentMissed(section)}%`.padStart(3, "!");

const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? "" : "s"}`;

export const lossInWords = (section: ExamSection, mode: RankMode) =>
  mode === "points" ? `${plural(pointsAtRisk(section), "point")} at risk` : `${percentMissed(section)}% missed`;

export const formula = (section: ExamSection) =>
  `${section.questions} questions × ${percentMissed(section)}% missed ≈ ${plural(pointsAtRisk(section), "point")}`;
