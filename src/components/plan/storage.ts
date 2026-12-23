// This device's copy of the plan answers. Every call survives blocked storage (private mode).
import { useSyncExternalStore } from "react";
import { checkKey, deriveProgress, planKey, PROGRESS_TTL_DAYS } from "@/lib/progress";
import { parseInputs, type PlanInputs } from "./logic";

export const draftKey = (exam: string) => `rl:plan-draft:${exam}`;

/** Written on success. `examDate`, `saved` and `createdAt` are what the continue banner (src/lib/progress.ts) reads. */
export type StoredPlan = PlanInputs & {
  planId: string;
  planUrl: string;
  checkSessionId: string | null;
  savedToAccount: false;
  saved: false;
  createdAt: string;
};

/** What the guard needs: whether a finished check (or an earlier plan) exists on this device. */
export type CheckState =
  | { kind: "finished"; sessionId: string; resultUrl: string }
  | { kind: "in_progress"; next: number }
  | { kind: "none" };

function get(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function parse(raw: string | null): unknown {
  try {
    return JSON.parse(raw ?? "null");
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage blocked: the answers stay on screen for this visit
  }
}

/** The raw finished-check mirror (`rl:check:<exam>`), sent with the plan request; the server validates it. */
export const readCheck = (exam: string) => parse(get(checkKey(exam)));

export const writeDraft = (exam: string, inputs: PlanInputs) => write(draftKey(exam), inputs);
export const writePlan = (exam: string, plan: StoredPlan) => write(planKey(exam), plan);

/** The draft first (the latest edits), then the built plan; plus the check the plan came from. */
export function restoreFrom(draftRaw: string | null, planRaw: string | null) {
  const plan = parse(planRaw) as { checkSessionId?: unknown } | null;
  return {
    inputs: parseInputs(parse(draftRaw)) ?? parseInputs(plan),
    hasPlan: parseInputs(plan) !== null,
    planSessionId: typeof plan?.checkSessionId === "string" ? plan.checkSessionId : null,
  };
}

/** A string, so useSyncExternalStore sees a stable snapshot; `null` on the server. */
function checkSnapshot(exam: string) {
  const { progress } = deriveProgress(exam, get(checkKey(exam)), null, Date.now(), PROGRESS_TTL_DAYS);
  if (progress.kind === "check_finished") return JSON.stringify({ kind: "finished", sessionId: progress.sessionId, resultUrl: progress.resultUrl });
  if (progress.kind === "check_in_progress") return JSON.stringify({ kind: "in_progress", next: progress.next });
  return JSON.stringify({ kind: "none" });
}

const subscribe = (listener: () => void) => {
  window.addEventListener("storage", listener);
  return () => window.removeEventListener("storage", listener);
};

/** This device's check, plan and draft, read after hydration; `null` while server-rendering. */
export function useDeviceState(exam: string) {
  const check = useSyncExternalStore(subscribe, () => checkSnapshot(exam), () => null);
  const planRaw = useSyncExternalStore(subscribe, () => get(planKey(exam)), () => null);
  const draftRaw = useSyncExternalStore(subscribe, () => get(draftKey(exam)), () => null);
  return { check: check === null ? null : (JSON.parse(check) as CheckState), planRaw, draftRaw };
}
