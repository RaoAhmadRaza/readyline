// How strong each exam section is, from full mocks. Pure: home (30), the mock result (26) and practice (18) share it.
import { READY } from "@/config/ready";

export type SectionScore = { right: number; of: number };

export type MockResult = {
  n: number;
  /** ISO date it was finished, in the learner's time zone. */
  date: string;
  right: number;
  /** Questions this learner had seen before. */
  repeated: number;
  /** By section name, as in the exam's data. */
  sections: Record<string, SectionScore>;
};

type Section = { name: string; approx: number };

export type SectionStrength = SectionScore & { section: string; pct: number; marks: number; isUnder: boolean };

/** The mocks the ready rules look at. */
export const latestMocks = <T>(mocks: readonly T[]) => mocks.slice(-READY.mocksInRow);

export const isUnderMinimum = ({ right, of }: SectionScore) => right * 100 < of * READY.sectionMinPct;

/** Rounded, but just under the minimum never reads as the minimum. */
export function percentOf(score: SectionScore) {
  const pct = Math.round((score.right / score.of) * 100);
  return isUnderMinimum(score) ? Math.min(pct, READY.sectionMinPct - 1) : pct;
}

/** One section's marks over several mocks. */
export const sumSection = (mocks: readonly MockResult[], section: string): SectionScore =>
  mocks.reduce(
    (sum, { sections }) => ({ right: sum.right + (sections[section]?.right ?? 0), of: sum.of + (sections[section]?.of ?? 0) }),
    { right: 0, of: 0 },
  );

/** The latest mocks together. Sections under the minimum come first, since they block "ready"; then the most marks at risk. */
export function sectionStrength(mocks: readonly MockResult[], sections: readonly Section[]) {
  const latest = latestMocks(mocks);
  const rows = sections
    .map(({ name, approx }) => ({ section: name, approx, ...sumSection(latest, name) }))
    .filter(({ of }) => of > 0)
    .map(({ approx, ...row }) => ({ ...row, pct: percentOf(row), isUnder: isUnderMinimum(row), atRisk: (approx * (row.of - row.right)) / row.of }))
    .toSorted((a, b) => Number(b.isUnder) - Number(a.isUnder) || b.atRisk - a.atRisk)
    .map(({ atRisk, ...row }): SectionStrength => ({ ...row, marks: Math.round(atRisk) }));
  return { from: latest.map(({ n }) => n), rows };
}
