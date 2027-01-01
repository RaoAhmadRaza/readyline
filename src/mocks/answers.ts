// Answer keys for the sample questions. Only the check endpoint imports this; a client import fails the build.
import "server-only";
import { codeSamples } from "@/data/codeSamples";
import { agentforceSalesConsultant } from "@/data/exams/agentforce-sales-consultant";
import { CODE_ORDER, codeSample, multiSample, q1 } from "./questions";
import type { AnswerKey } from "./verdict";

const GUIDE = "/exams/b2c-commerce-developer/guide";

const q1Answer: AnswerKey = {
  correctOptionIds: ["o2"],
  reasons: {
    o1: "Holds upload settings for your code, not the site's cartridge path.",
    o2: "Set per site under Administration › Sites › Manage Sites › Settings.",
    o3: "Build and dependency config only. It never decides which cartridges load.",
    o4: "Templates render pages. They don't decide which cartridges load.",
  },
  easyToMixUp: "Cartridge path is set per site in Business Manager, not in `dw.json`, which only holds upload credentials.",
  source: { title: "Cartridge path settings", url: "#", checkedAt: "12 Dec 2026" },
  guide: { title: "Cartridge paths", href: `${GUIDE}/setup#cartridge-paths` },
};

const multiAnswer: AnswerKey = {
  correctOptionIds: ["m2", "m4"],
  reasons: {
    m1: "Base code is replaced on every upgrade, so changes there are lost.",
    m2: "Cartridges on the left win, so the platform finds your controller first.",
    m3: "Build and dependency config only. Routes are never registered there.",
    m4: "`server.extend(module.superModule)` keeps the base routes; `server.append` adds to Show.",
    m5: "Holds upload settings for your code. It has no say in routing.",
  },
  easyToMixUp: "`server.append` adds to the base route; `server.replace` throws the base route away.",
  source: { title: "Customizing controllers", url: "#", checkedAt: "12 Dec 2026" },
  guide: { title: "Controllers and routes", href: `${GUIDE}/application-development#controllers-and-routes` },
};

const controllers = codeSamples.find((sample) => sample.id === "controllers")!;
const codeAnswer: AnswerKey = {
  correctOptionIds: CODE_ORDER.flatMap((index) => (controllers.options[index].isCorrect ? [`c${index + 1}`] : [])),
  reasons: Object.fromEntries(CODE_ORDER.map((index) => [`c${index + 1}`, controllers.options[index].reason])),
  source: { title: "Extending routes", url: "#", checkedAt: "12 Dec 2026" },
  guide: { title: "Controllers and routes", href: `${GUIDE}/application-development#controllers-and-routes` },
};

const salesQ1 = agentforceSalesConsultant.question1;
// DRAFT, like its question.
const salesQ1Answer: AnswerKey = {
  correctOptionIds: ["s3"],
  reasons: {
    s1: "It may help later, but nobody knows yet where the extra clicks come from.",
    s2: "It changes one page before you know which steps slow the reps down.",
    s3: "Seeing how reps log calls today shows which steps to remove. The tool comes after.",
    s4: "It adds a task for every call, and may automate a step that reps don't need.",
  },
  easyToMixUp: "Each other option can be part of the answer later. First find out what takes the clicks.",
  source: { title: "Discovery", url: "#", checkedAt: "not yet (draft)" },
  guide: { title: "Discovery", href: agentforceSalesConsultant.guideHref },
};

export const answerKeys: Record<string, { question: typeof q1; key: AnswerKey }> = {
  [q1.id]: { question: q1, key: q1Answer },
  [multiSample.id]: { question: multiSample, key: multiAnswer },
  [codeSample.id]: { question: codeSample, key: codeAnswer },
  [salesQ1.id]: { question: salesQ1, key: salesQ1Answer },
};
