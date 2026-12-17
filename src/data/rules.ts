/** The four public ready rules, with the sample learner from section 4. */

export type Rule = {
  id: number;
  text: string;
  met: boolean;
  why: string;
  detail: string;
  /** What the switch says when this is the only rule that fails. */
  failure: string;
  /** Shown instead of a cross when the rule is not met. */
  tag?: string;
  tip?: string;
};

export const rules: readonly Rule[] = [
  {
    id: 1,
    text: "Two mocks in a row at 45/60 or more",
    met: true,
    why: "One good mock can be luck. Two in a row is a pattern. 45 is the pass mark plus a 10-point margin.",
    detail: "Mock 1: 46 · Mock 2: 47",
    failure: "a mock is under 45",
  },
  {
    id: 2,
    text: "Both made of unseen questions",
    met: true,
    why: "Seen questions inflate scores. Mocks come from a separate pool you never practise on.",
    detail: "0 repeated questions",
    failure: "some questions were seen before",
  },
  {
    id: 3,
    text: "No section under 60% across both",
    met: false,
    why: "One weak section can sink a pass. We count both mocks together because 7 Setup questions is too few to judge alone.",
    detail: "Setup: 8 of 14 · needs 9",
    failure: "Setup is under 60%",
    tag: "Setup 57%",
    tip: "8 of 14 Setup correct · needs 9",
  },
  {
    id: 4,
    text: "Latest mock under 14 days old",
    met: true,
    why: "Knowledge fades. A recent result describes you now.",
    detail: "Last mock: 4 days ago",
    failure: "the latest mock is too old",
  },
];

/** One flag per rule, in order. */
export type MetFlags = readonly boolean[];

export const exampleMet: MetFlags = rules.map((rule) => rule.met);

export const countMet = (met: MetFlags) => met.filter(Boolean).length;

/** How far the lever leans: 0 is NOT YET, 1 is READY. */
export const leverAt = (met: MetFlags) => countMet(met) / rules.length;

export const switchMessage = (met: MetFlags) => {
  const failing = rules.filter((_, i) => !met[i]);
  if (failing.length === 0) return "Ready. All four rules are met.";
  if (failing.length === 1) return `Not yet. Rule ${failing[0].id}: ${failing[0].failure}.`;
  const ids = failing.map((rule) => rule.id);
  return `Not yet. Rules ${ids.slice(0, -1).join(", ")} and ${ids.at(-1)} are not met.`;
};

export const verdictText = (met: MetFlags) =>
  `${countMet(met)} of ${rules.length} rules met. ${countMet(met) === rules.length ? "Ready" : "Not yet"}.`;
