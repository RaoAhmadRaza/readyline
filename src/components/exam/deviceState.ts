import type { CheckResult } from "@/components/question/types";
import {
  bannerText,
  checkKey,
  deriveProgress,
  dismissKey,
  fillBanner,
  planKey,
  PROGRESS_TTL_DAYS,
  readProgress,
  type ExamProgress,
} from "@/lib/progress";

/** What the exam page itself remembers: question 1. The check and plan live in @/lib/progress. */
export type ExamDeviceState = { q1?: { selected: string[]; dontKnow: boolean; result: CheckResult } };

export type StateName = "none" | "q1" | "check-progress" | "check-finished" | "plan";

/** The no-JavaScript form's "I don't know" choice, in the answer page URL. */
export const DONT_KNOW = "dont-know";

export const storageKey = (slug: string) => `rl:exam:${slug}`;

const STATE_OF_KIND: Record<ExamProgress["kind"], StateName> = {
  none: "none",
  check_in_progress: "check-progress",
  check_finished: "check-finished",
  plan_unsaved: "plan",
};

/** Stored data is untrusted, so anything malformed is "not answered". */
export function hasSavedQ1(raw: string | null): boolean {
  try {
    const q1 = JSON.parse(raw ?? "null")?.q1;
    const result = q1?.result;
    return (
      Array.isArray(q1?.selected) &&
      typeof q1.dontKnow === "boolean" &&
      Array.isArray(result?.correctOptionIds) &&
      typeof result.verdict === "string" &&
      typeof result.reasons === "object"
    );
  } catch {
    return false;
  }
}

export function parseDeviceState(raw: string | null): ExamDeviceState {
  if (!hasSavedQ1(raw)) return {};
  const { selected, dontKnow, result } = JSON.parse(raw as string).q1;
  return { q1: { selected, dontKnow, result } };
}

/** The page root's data-rl-state: which banner shows. Question 1's own state never needs to be known before paint. */
export const bannerState = (progress: ExamProgress): StateName => STATE_OF_KIND[progress.kind];

export const stateName = (progress: ExamProgress, isQ1Answered: boolean): StateName =>
  progress.kind === "none" && isQ1Answered ? "q1" : bannerState(progress);

export function readDeviceState(slug: string): ExamDeviceState {
  try {
    return parseDeviceState(window.localStorage.getItem(storageKey(slug)));
  } catch {
    return {}; // storage blocked
  }
}

/** The page's state on the client: the same answer the pre-paint script gives. */
export function readExamState(slug: string): { name: StateName; progress: ExamProgress } {
  const progress = readProgress(slug);
  return { name: stateName(progress, !!readDeviceState(slug).q1), progress };
}

/** The check (screen 4) keeps its summary under the same key. */
function parseObject(raw: string | null): { check?: unknown } {
  try {
    return Object(JSON.parse(raw ?? "null"));
  } catch {
    return {};
  }
}

/** Returns false when storage is blocked or full: the page still works, it just won't remember. */
export function writeDeviceState(slug: string, state: ExamDeviceState): boolean {
  try {
    const { check } = parseObject(window.localStorage.getItem(storageKey(slug)));
    window.localStorage.setItem(storageKey(slug), JSON.stringify(check ? { ...state, check } : state));
    window.dispatchEvent(new StorageEvent("storage", { key: storageKey(slug) }));
    return true;
  } catch {
    return false;
  }
}

export const forgetQ1 = (slug: string) => writeDeviceState(slug, {});

/** Where question 1's next button, the phone bar and the banner send this visitor. */
export function nextStep(slug: string, name: StateName) {
  const check = `/exams/${slug}/check`;
  if (name === "plan") return { label: "See my plan", href: `/exams/${slug}/plan` };
  if (name === "check-finished") return { label: "See my result", href: `${check}/result` };
  if (name === "check-progress") return { label: "Continue the check", href: check };
  return { label: "Take the 10-question check →", href: check };
}

/** Safe inside a <script> tag: "<" can never close it. */
export const toScriptJson = (value: unknown) => JSON.stringify(value).replace(/</g, "\\u003c");

/**
 * Runs before the rest of the page is parsed, as the first child of the page root: sets data-rl-state (and
 * data-rl-dismissed) on it, so CSS shows the right banner at first paint and nothing moves later. Leaves the
 * progress in window.__RL_PROGRESS__ for the banner's own script.
 */
export const stateScript = (slug: string) =>
  `(function(s){var r=s.parentElement,n="none",p={kind:"none"};try{var l=localStorage,c=${toScriptJson(checkKey(slug))},` +
  `k=${toScriptJson(planKey(slug))},d=(${deriveProgress})(${toScriptJson(slug)},l.getItem(c),l.getItem(k),Date.now(),${PROGRESS_TTL_DAYS});` +
  `if(d.expired){l.removeItem(c);l.removeItem(k)}p=d.progress;n=${toScriptJson(STATE_OF_KIND)}[p.kind];` +
  `if(sessionStorage.getItem(${toScriptJson(dismissKey(slug))}))r.setAttribute("data-rl-dismissed","")}catch(e){}` +
  `window.__RL_PROGRESS__=p;r.setAttribute("data-rl-state",n)})(document.currentScript)`;

/** Runs right after the banner: writes the saved numbers, dates and links into it before first paint. */
export const bannerScript = () =>
  `(function(b){var p=window.__RL_PROGRESS__;if(!p||p.kind==="none")return;` +
  `try{(${fillBanner})(b,(${bannerText})(p,Date.now()))}catch(e){}})(document.currentScript.previousElementSibling)`;
