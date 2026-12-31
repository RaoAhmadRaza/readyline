// Ticked tasks and past days of each learner's plan, in memory until Supabase. Server only.
// Home and the plan's own changes read it too, so this file imports nothing from them.
import "server-only";
import type { Account } from "@/mocks/auth";
import type { Plan } from "@/lib/planBuilder";
import { taskId, type PlanProgress } from "@/lib/planProgress";

type Kept = PlanProgress & { plan: string };
type Owner = { account: Pick<Account, "id">; exam: string; /** The sample's name, or null for the learner's own plan. */ sample: string | null };

const holder = globalThis as typeof globalThis & { __rlPlanProgress?: Map<string, Kept> };
const kept = (holder.__rlPlanProgress ??= new Map());
const keyOf = ({ account, exam, sample }: Owner) => [account.id, exam, sample ?? ""].join("|");

/** Names one version of a plan. Ticks belong to it. */
export const versionOf = ({ id, version }: Plan) => `${id}.${version}`;

export function progressOf(owner: Owner, plan: Plan, start: PlanProgress = { past: [], done: {} }): PlanProgress {
  const own = kept.get(keyOf(owner));
  if (!own) return start;
  if (own.plan === versionOf(plan)) return own;
  // The plan was made again somewhere else: ticks of its days belong to the old one.
  return { past: own.past, done: Object.fromEntries(Object.entries<string>(own.done).filter(([id]) => id < plan.builtOn)) };
}

export const keepProgress = (owner: Owner, plan: Plan, progress: PlanProgress) => kept.set(keyOf(owner), { ...progress, plan: versionOf(plan) });

/** Ticks a task of the plan, or takes the tick off. Practice (19) and reviews (21) call it when a set from the plan is finished. */
export function tickTask(owner: Owner, plan: Plan, progress: PlanProgress, id: string, doneOn: string | null) {
  const done = { ...progress.done };
  if (doneOn) done[id] = doneOn;
  else delete done[id];
  keepProgress(owner, plan, { past: progress.past, done });
}

export const findTask = (plan: Plan, id: string) => plan.days.flatMap(({ date, tasks }) => tasks.map((task, i) => ({ id: taskId(date, i), task }))).find((one) => one.id === id)?.task ?? null;

/** The ids ticked by this learner, whatever their plan looks like: home's sample day asks. */
export const tickedIds = (owner: Owner) => new Set(Object.keys(kept.get(keyOf(owner))?.done ?? {}));

/** The account was deleted. */
export function forgetProgress(accountId: string) {
  for (const key of kept.keys()) if (key.startsWith(`${accountId}|`)) kept.delete(key);
}
