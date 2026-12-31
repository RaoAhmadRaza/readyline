// The sample learner's address and mocks (docs/screens/SIGNED-IN.md). A file of its own: Home, the mock history and the orders
// all read it, and Home reads the other two. Server only.
import "server-only";
import { sectionSlug, type HomeExam } from "@/components/home-screen/logic";
import type { MockResult } from "@/lib/strength";

export const SAMPLE_EMAIL = "ahmed@gmail.com";
export const SECOND_MOCK = "2027-01-16";
export const THIRD_MOCK = "2027-01-17";
/** Right answers in each section, the largest section first, but Setup before the B2C site. */
const RESULTS = [
  { n: 1, date: "2027-01-10", rights: [26, 10, 4, 6] },
  { n: 2, date: SECOND_MOCK, rights: [26, 11, 4, 6] },
  { n: 3, date: THIRD_MOCK, rights: [27, 11, 6, 6] },
];

/** Section names come from the exam's data, matched by their address, so a rename can't break the sample. */
export function sampleSections(exam: Pick<HomeExam, "sections">) {
  const setup = exam.sections.find((section) => sectionSlug(section) === "setup") ?? exam.sections.at(-1)!;
  // Sections run from the largest to the smallest; the table above lists Setup before the B2C site.
  const others = exam.sections.filter(({ name }) => name !== setup.name);
  return { setup, order: [...others.slice(0, 2), setup, ...others.slice(2)] };
}

/** The sample learner's three mocks, oldest first. The mock result (26) shows the same ones. */
export function sampleMocks(exam: Pick<HomeExam, "sections">, results: readonly { n: number; date: string; rights: number[] }[] = RESULTS): MockResult[] {
  const { order } = sampleSections(exam);
  return results.map(({ n, date, rights }) => ({
    n,
    date,
    repeated: 0,
    right: rights.reduce((sum, right) => sum + right, 0),
    sections: Object.fromEntries(rights.map((right, i) => [order[i].name, { right, of: order[i].approx }])),
  }));
}
