/**
 * Screen 6, "Points at risk": how many of the 60 exam marks a section's check answers put at risk.
 * Pure, so the result page, the check (for the banner's top section) and later the server all agree.
 */

export type SectionInput = { section: string; examQuestions: number; weightPct: number };
export type AnswerInput = { section: string; correct: boolean; dontKnow: boolean };

export type SectionResult = SectionInput & {
  right: number;
  asked: number;
  dontKnow: number;
  /** examQuestions × (asked − right) / asked. "I don't know" counts as wrong. */
  atRisk: number;
  atRiskShown: number;
};

/** Ranked by marks at risk; ties go to the larger section, then the exam data's order. Sections not asked are left out. */
export function pointsAtRisk(sections: SectionInput[], answers: AnswerInput[]): SectionResult[] {
  return sections
    .map((input) => {
      const own = answers.filter(({ section }) => section === input.section);
      const right = own.filter(({ correct }) => correct).length;
      const asked = own.length;
      const atRisk = asked === 0 ? 0 : (input.examQuestions * (asked - right)) / asked;
      return {
        ...input,
        right,
        asked,
        dontKnow: own.filter(({ dontKnow }) => dontKnow).length,
        atRisk,
        atRiskShown: Math.round(atRisk),
      };
    })
    .filter(({ asked }) => asked > 0)
    .toSorted((a, b) => b.atRisk - a.atRisk || b.examQuestions - a.examQuestions);
}

/** The sum of the rounded values, so the numbers on the page add up. */
export const totalAtRisk = (results: SectionResult[]) => results.reduce((sum, { atRiskShown }) => sum + atRiskShown, 0);

export const EXAM_MARKS = 60;

export const isAbovePass = (total: number, passScore: number) => EXAM_MARKS - total >= passScore;

export function resultSentence(results: SectionResult[], right: number, total: number) {
  if (right === total) return `You got ${total} of ${total}. No section is losing marks on this check.`;
  if (right === 0) {
    const largest = results.toSorted((a, b) => b.examQuestions - a.examQuestions)[0];
    return `That’s the starting line. ${largest.section} is where the most marks are, so start there.`;
  }
  return `You got ${right} of ${total}. ${results[0].section} is costing you the most. Start there.`;
}

export const estimateNote = (right: number, total: number) =>
  right === total
    ? "Ten questions can’t show you’re ready. A plan with practice and two mocks can."
    : "Ten questions give an early estimate. It gets sharper with every question you practise.";

export function totalLine(total: number, passScore: number) {
  if (isAbovePass(total, passScore)) {
    return { isAbove: true, text: "On these 10 questions you’d be above the pass mark. That’s a start, not a verdict: ‘ready’ needs two full mocks." };
  }
  return { isAbove: false, text: `The pass mark is ${passScore} of ${EXAM_MARKS}.` };
}

/** "" when there were none. */
export const dontKnowLine = (count: number) =>
  count === 0 ? "" : count === 1 ? "1 was ‘I don’t know’." : `${count} were ‘I don’t know’.`;

/** The tooltip: "32 exam questions × 40% wrong ≈ 13". */
export const atRiskSum = ({ examQuestions, asked, right, atRiskShown }: SectionResult) =>
  `${examQuestions} exam questions × ${Math.round(((asked - right) / asked) * 100)}% wrong ≈ ${atRiskShown}`;
