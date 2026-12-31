// The sample learner's mistakes and saved questions (docs/screens/SIGNED-IN.md), on Thursday 14 January 2027. Server only.
// The four with a question id are real practice samples; the other lines are drafts for the list and still need a subject expert.
import "server-only";
import type { Mistake } from "@/components/reviews/types";
import { REVIEWS } from "@/config/reviews";
import { addDays } from "@/lib/planBuilder";
import { codeSample, multiSample, q1, storySample } from "@/mocks/questions";

export const SAMPLES = ["day", "none-due", "missed", "new", "slow", "failed"] as const;
export type SampleName = (typeof SAMPLES)[number];

const APP = "application-development";
const DATA = "data-management";
const SITE = "work-with-a-b2c-site";
const SETUP = "setup";

const [THU, FRI, SAT, MON, NEXT_THU] = ["2027-01-14", "2027-01-15", "2027-01-16", "2027-01-18", "2027-01-21"];
/** What was due on Friday was due on Tuesday instead. */
const MISSED_DAY = "2027-01-12";
const CLEARED = 23;

/** Section, question, topic, times missed, which gap it waits for, the day it returns, and its id when it has one. */
type Line = [section: string, text: string, topic: string, missed: number, step: number, due: string, id?: string];
const LINES: Line[] = [
  [APP, q1.text, "Cartridge paths", 3, 0, THU, q1.id],
  [APP, multiSample.text, "Controllers and routes", 2, 1, THU, multiSample.id],
  [APP, "A form on the account page loses its values after an error.", "Forms", 1, 1, THU],
  [APP, codeSample.text, "Controllers and routes", 2, 1, FRI, codeSample.id],
  [APP, storySample.text, "Cartridge paths", 1, 1, SAT, storySample.id],
  [APP, "A controller must save a change to a custom object.", "Transactions", 1, 2, MON],
  [DATA, "Stock shows as zero on one site but not the other.", "Inventory", 2, 0, THU],
  [DATA, "A sale price must start at midnight on Friday.", "Price books", 1, 1, FRI],
  [DATA, "A category shows its products in the wrong order.", "Catalogs and categories", 1, 1, SAT],
  [DATA, "A product must be hidden from one site only.", "Catalogs and categories", 1, 2, SAT],
  [DATA, "A new product attribute must show in Business Manager.", "Custom attributes", 1, 2, NEXT_THU],
  [SETUP, "A deployed code version must go live tonight.", "Code versions", 2, 2, THU],
  [SETUP, "A new sandbox must load your cartridge first.", "Cartridge paths", 1, 1, FRI],
  [SETUP, "Cartridges upload from the editor but nothing changes.", "Uploading code", 1, 2, SAT],
  [SETUP, "An old code version must be restored after a bad release.", "Code versions", 1, 2, NEXT_THU],
  [SITE, "A banner must show to returning shoppers only.", "Content slots", 1, 0, THU],
  [SITE, "A merchandiser must check tomorrow's homepage today.", "Site preview", 1, 1, SAT],
];

const dueIn = (name: SampleName, due: string) => (name === "missed" && due === FRI ? MISSED_DAY : due);

/** `sectionNames`: by the slug of each section, so a rename in the exam's data can't break the sample. */
export function sampleMistakes(name: SampleName, sectionNames: Record<string, string>): { mistakes: Mistake[]; cleared: number } {
  if (name === "new") return { mistakes: [], cleared: 0 };
  const lines = LINES.map((line, i) => ({ line, id: line[6] ?? `sample-mistake-${i + 1}` })).filter(({ line }) => name !== "none-due" || line[5] !== THU);
  const mistakes = lines.map(({ line: [section, text, topic, missed, step, due], id }): Mistake => ({
    id,
    text,
    topic,
    section: sectionNames[section],
    missed,
    step,
    last: addDays(dueIn(name, due), -REVIEWS.intervals[step]),
  }));
  return { mistakes, cleared: CLEARED };
}

export const sampleSaved = (name: SampleName): [id: string, savedAt: string][] =>
  name === "new"
    ? []
    : [
        [storySample.id, "2027-01-09T09:00:00.000Z"],
        [q1.id, "2027-01-11T09:00:00.000Z"],
        [codeSample.id, "2027-01-13T09:00:00.000Z"],
      ];
