import type { CheckResult, QuestionContext, QuestionPublic } from "./types";

const LETTERS = "ABCDEF";
export const letterOf = (index: number) => LETTERS[index];

export type Phase = "answering" | "checking" | "failed" | "done";

export type CardState = {
  selected: string[];
  ruledOut: string[];
  phase: Phase;
  dontKnow: boolean;
  /** True once a check has waited 3 s. */
  isSlow: boolean;
  /** Counts refused ticks; 0 means no warning. A new number restarts the flash. */
  overLimit: number;
  result?: CheckResult;
};

export const INITIAL_STATE: CardState = {
  selected: [],
  ruledOut: [],
  phase: "answering",
  dontKnow: false,
  isSlow: false,
  overLimit: 0,
};

export type Action =
  | { type: "choose"; id: string; question: Pick<QuestionPublic, "mode" | "choose"> }
  | { type: "ruleOut"; id: string }
  | { type: "checking"; dontKnow: boolean }
  | { type: "slow" }
  | { type: "failed" }
  | { type: "done"; result: CheckResult }
  | { type: "overLimitEnd" };

const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

/** The answer can change until it is sent; a failed check keeps it editable. */
const canEdit = (phase: Phase) => phase === "answering" || phase === "failed";

export function reducer(state: CardState, action: Action): CardState {
  switch (action.type) {
    case "choose": {
      if (!canEdit(state.phase)) return state;
      const { mode, choose } = action.question;
      if (mode === "single") return { ...state, selected: [action.id] };
      const isAdding = !state.selected.includes(action.id);
      if (isAdding && choose !== undefined && state.selected.length >= choose) {
        return { ...state, overLimit: state.overLimit + 1 };
      }
      return { ...state, selected: toggle(state.selected, action.id), overLimit: 0 };
    }
    case "ruleOut":
      return canEdit(state.phase) ? { ...state, ruledOut: toggle(state.ruledOut, action.id) } : state;
    case "checking":
      return { ...state, phase: "checking", dontKnow: action.dontKnow, isSlow: false, overLimit: 0 };
    case "slow":
      return state.phase === "checking" ? { ...state, isSlow: true } : state;
    case "failed":
      return { ...state, phase: "failed", isSlow: false };
    case "done":
      return { ...state, phase: "done", isSlow: false, result: action.result };
    case "overLimitEnd":
      return { ...state, overLimit: 0 };
  }
}

/** The same options, in any order. */
export const sameChoice = (a: string[], b: string[]) => a.length === b.length && a.every((id) => b.includes(id));

/** One option for a single answer; exactly N for "Choose N". */
export function isValidAnswer(selected: string[], question: Pick<QuestionPublic, "mode" | "choose">) {
  if (question.mode === "single") return selected.length === 1;
  return question.choose === undefined ? selected.length > 0 : selected.length === question.choose;
}

type ContextRules = { hasDontKnow: boolean; hasCheck: boolean; hasExplanation: boolean; hasFlag: boolean };

export const CONTEXT_RULES: Record<QuestionContext, ContextRules> = {
  q1: { hasDontKnow: true, hasCheck: true, hasExplanation: true, hasFlag: false },
  check: { hasDontKnow: true, hasCheck: true, hasExplanation: true, hasFlag: false },
  guide: { hasDontKnow: false, hasCheck: true, hasExplanation: true, hasFlag: false },
  // The mock only saves the selection: no feedback until it is submitted.
  mock: { hasDontKnow: false, hasCheck: false, hasExplanation: false, hasFlag: true },
  practice: { hasDontKnow: true, hasCheck: true, hasExplanation: true, hasFlag: true },
};

/** Exam style: the learner sees everything at the end of the set, so the card only takes the answer. */
export const withoutFeedback = (rules: ContextRules): ContextRules => ({ ...rules, hasDontKnow: false, hasCheck: false, hasExplanation: false });

export function nextLabel(context: QuestionContext, isLast = false): string | null {
  if (context === "q1") return "Take the 10-question check →";
  if (context === "check") return isLast ? "See my result →" : "Next question →";
  if (context === "practice") return isLast ? "Finish set →" : "Next question →";
  return null;
}

type KeyPress = Pick<KeyboardEvent, "key" | "altKey" | "ctrlKey" | "metaKey">;

/** Left or right, which change the question in a mock. With Alt, Ctrl or Cmd it belongs to the browser (Alt+Left goes back). */
export const isPageArrow = ({ key, altKey, ctrlKey, metaKey }: KeyPress) =>
  (key === "ArrowLeft" || key === "ArrowRight") && !altKey && !ctrlKey && !metaKey;

export type OptionResult = "correct" | "chosen-wrong" | "wrong";

export function optionResult(id: string, result: CheckResult, selected: string[]): OptionResult {
  if (result.correctOptionIds.includes(id)) return "correct";
  return selected.includes(id) ? "chosen-wrong" : "wrong";
}

/** "B, Business Manager site settings, correct, your answer" */
export function resultLabel(letter: string, text: string, kind: OptionResult, isChosen: boolean, isTrap = false) {
  const words = kind === "correct" ? ["correct"] : ["wrong"];
  return [letter, text, ...words, ...(isTrap ? ["trap"] : []), ...(isChosen ? ["your answer"] : [])].join(", ");
}

/** "This comes back tomorrow." */
export const comesBackLine = (days: number) => `This comes back ${days === 1 ? "tomorrow" : `in ${days} days`}.`;

/** "Review · 3 days later" */
export const reviewLabel = (days: number) => `Review · ${days} ${days === 1 ? "day" : "days"} later`;

/** The question's text around its deciding words, or null when they aren't in it. */
export function splitAt(text: string, words: string): [string, string, string] | null {
  const at = text.indexOf(words);
  return at < 0 || words === "" ? null : [text.slice(0, at), words, text.slice(at + words.length)];
}

/** Text spans with `code` split out, for question text, reasons and the mix-up note. */
export function splitInlineCode(text: string): { text: string; isCode: boolean }[] {
  return text
    .split("`")
    .map((part, i) => ({ text: part, isCode: i % 2 === 1 }))
    .filter((part) => part.text !== "");
}
