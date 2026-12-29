// The four ready rules and the sentence they lead to. Pure: home (30) and the mock result (26) show the same answer.
import { READY } from "@/config/ready";
import { isUnderMinimum, latestMocks, percentOf, sumSection, type MockResult } from "./strength";

export type ReadyRule = { key: "row" | "unseen" | "sections" | "fresh"; name: string; isMet: boolean; proof: string };
export type ReadyAnswer = { isReady: boolean; sentence: string; rules: ReadyRule[] };

type Exam = { readyScore: number; sections: readonly { name: string }[] };

const DAY_MS = 86_400_000;
const daysSince = (date: string, today: string) => Math.round((Date.parse(today) - Date.parse(date)) / DAY_MS);
const ago = (days: number) => (days <= 0 ? "Today" : `${days} ${days === 1 ? "day" : "days"} ago`);

function rowRule(latest: readonly MockResult[], line: number): Pick<ReadyRule, "isMet" | "proof"> {
  const last = latest.at(-1)!;
  if (last.right < line) return { isMet: false, proof: `${last.right}, needs ${line}` };
  if (latest.length < READY.mocksInRow || latest.some(({ right }) => right < line)) return { isMet: false, proof: `${last.right}, one more to go` };
  return { isMet: true, proof: latest.map(({ right }) => right).join(", then ") };
}

/** One mock has too few questions in a small section to judge it. */
function sectionRule(latest: readonly MockResult[], sections: Exam["sections"]) {
  if (latest.length < READY.mocksInRow) return { isMet: false, isWaiting: true, weakest: "", proof: `Checked after mock ${latest.at(-1)!.n + 1}` };
  const [weakest] = sections
    .map(({ name }) => ({ name, ...sumSection(latest, name) }))
    .filter(({ of }) => of > 0)
    .toSorted((a, b) => a.right / a.of - b.right / b.of);
  return { isMet: !isUnderMinimum(weakest), isWaiting: false, weakest: weakest.name, proof: `${weakest.name} ${weakest.right} of ${weakest.of}, ${percentOf(weakest)}%` };
}

/** Null before the first finished mock. `mocks` run from the oldest to the newest. */
export function readyAnswer(mocks: readonly MockResult[], exam: Exam, today: string): ReadyAnswer | null {
  const latest = latestMocks(mocks);
  const last = latest.at(-1);
  if (!last) return null;
  const line = exam.readyScore;
  const row = rowRule(latest, line);
  const repeated = latest.reduce((sum, mock) => sum + mock.repeated, 0);
  const sections = sectionRule(latest, exam.sections);
  const age = daysSince(last.date, today);
  const isFresh = age < READY.freshDays;
  const isReady = row.isMet && repeated === 0 && sections.isMet && isFresh;

  const proofOf = (isMet: boolean, proof: string) => (isMet ? proof : `Not yet · ${proof}`);
  const rules: ReadyRule[] = [
    { key: "row", name: "Two mocks in a row", isMet: row.isMet, proof: proofOf(row.isMet, row.proof) },
    { key: "unseen", name: "Unseen questions", isMet: repeated === 0, proof: proofOf(repeated === 0, `${repeated} repeated`) },
    { key: "sections", name: `No section under ${READY.sectionMinPct}%`, isMet: sections.isMet, proof: sections.isWaiting ? sections.proof : proofOf(sections.isMet, sections.proof) },
    { key: "fresh", name: `Latest mock under ${READY.freshDays} days old`, isMet: isFresh, proof: proofOf(isFresh, ago(age)) },
  ];

  /** The first thing in the way, the one that costs the most first. */
  function sentence() {
    if (isReady) return "Ready. Two good mocks, no weak section.";
    if (last!.right < line) return `Not yet. You're ${line - last!.right} below the ready line.`;
    if (!row.isMet) return "Not yet. One good mock so far.";
    if (!sections.isMet) return `Not yet. ${sections.weakest} is under ${READY.sectionMinPct}%.`;
    if (repeated > 0) return `Not yet. ${repeated} ${repeated === 1 ? "question wasn't" : "questions weren't"} new to you.`;
    return `Not yet. Your latest mock is ${age} days old.`;
  }
  return { isReady, sentence: sentence(), rules };
}
