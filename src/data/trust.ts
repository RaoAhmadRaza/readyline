/** Sample content. Every line here is a public claim: check it before launch (docs/sections/08-trust.md). */
export const specRows = [
  { k: "WRITTEN BY", v: "Certified B2C developers", more: "Named authors with the credential they write for." },
  { k: "CHECKED BY", v: "A second expert, every question", more: "Nothing is published with one pair of eyes." },
  { k: "SOURCE", v: "Linked official documentation", more: "Every question links the page it’s built from, with the date checked." },
  { k: "NEVER", v: "Questions remembered from a real exam", more: "Authors confirm this in writing. If one slips in, it’s removed." },
];

export type SpecRow = (typeof specRows)[number];

export const isNever = ({ k }: SpecRow) => k === "NEVER";

/** The life of a question, in order. */
export const lifecycle = [
  { name: "Draft", tip: "Written from the official docs, never from memory of an exam." },
  { name: "Expert check", tip: "A certified expert checks the answer and every reason." },
  { name: "Second check", tip: "A second person checks all of it again." },
  { name: "Published", tip: "Live, with its source and the date checked." },
  { name: "Recheck due", tip: "After each Salesforce release, or when learners report it." },
  { name: "Retired", tip: "Out of date, so nobody is asked it again." },
];

export const LIVE_STAGE = "Published";

export type Change = {
  date: string;
  id?: string;
  text: string;
  detail?: string;
  before?: string;
  after?: string;
  affected?: string;
};

/** Newest first. #B2C-0142 is question 1, the one in section 2. */
export const changelog: Change[] = [
  {
    date: "9 Dec",
    id: "#B2C-0142",
    text: "option reason clarified",
    before: "dw.json sets the cartridge path.",
    after: "dw.json holds upload settings, not the site path.",
    affected: "Rescored for 0 learners",
  },
  { date: "2 Dec", text: "Winter ’27 release rechecked", detail: "60 B2C questions checked · 2 updated · 0 retired" },
  { date: "28 Nov", text: "12 Setup questions added", detail: "Setup practice pool: 28 → 40" },
];

export type Release = { name: string; state: "done" | "review"; note: string };

export const releases: Release[] = [
  { name: "Summer ’26", state: "done", note: "Rechecked · 3 questions updated" },
  { name: "Winter ’27", state: "done", note: "Rechecked · 2 questions updated" },
  { name: "Spring ’27", state: "review", note: "Release notes are out. We recheck before it goes live." },
];
