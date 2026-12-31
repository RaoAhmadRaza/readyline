// The practice samples WITH their answers. Server only: the browser gets a question without them, and one answer after each check.
import "server-only";
import type { QuestionPublic } from "@/components/question/types";
import { answerKeys } from "@/mocks/answers";
import { codeSample, multiSample, q1, storySample } from "@/mocks/questions";
import type { AnswerKey } from "@/mocks/verdict";

export type PracticeItem = { question: QuestionPublic; key: AnswerKey };

const SECTION = "Application development";
const inSection = (question: QuestionPublic): QuestionPublic => ({ ...question, section: SECTION });

const q1Key = answerKeys[q1.id].key;

const cartridgePath: PracticeItem = {
  question: inSection(q1),
  key: {
    ...q1Key,
    // The trap sentence says the same, so practice leaves this out. Question 1 and the check keep it.
    easyToMixUp: undefined,
    trap: {
      optionId: "o1",
      text: "It looks right because every developer sets up this file, but it only holds upload settings for your code, not the site's cartridge path.",
    },
    decidingWords: "cartridge path",
  },
};

/** Draft: the reasons still need a subject expert. */
const story: PracticeItem = {
  question: inSection(storySample),
  key: {
    correctOptionIds: ["s4"],
    reasons: {
      s1: "Both sites share the base cartridge, so both would change.",
      s2: "The UK site would show the size guide too.",
      s3: "Replication copies data and code between instances. It doesn't choose which cartridges a site loads.",
      s4: "Each site has its own cartridge path, so only the German site loads the new template.",
    },
    source: { title: "Cartridge path settings", url: "#", checkedAt: "not yet (draft)" },
    guide: q1Key.guide,
  },
};

const fromBank = (question: QuestionPublic): PracticeItem => ({ question: inSection(question), key: answerKeys[question.id].key });

/** In the order the samples come round. The right answers are B, B and D, D, and C. */
export const practiceItems: PracticeItem[] = [cartridgePath, fromBank(multiSample), story, fromBank(codeSample)];
