// This device's copies of a guest's work, once the account holds it.
const CHECK = "rl:check:";
const DRAFT = "rl:plan-draft:";
const PLANS = ["rl:plan:", DRAFT];

/** Finished checks go; one still in progress stays, so the learner can finish it here. */
export const isMoved = (key: string, value: string | null) => {
  if (PLANS.some((prefix) => key.startsWith(prefix))) return true;
  if (!key.startsWith(CHECK) || key === "rl:check:abandon-queue") return false;
  try {
    return (JSON.parse(value ?? "null") as { status?: unknown } | null)?.status !== "in_progress";
  } catch {
    return true; // damaged: nothing to keep
  }
};

function forget(isGone: (key: string, value: string | null) => boolean) {
  try {
    const keys = Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index) ?? "");
    for (const key of keys) if (isGone(key, localStorage.getItem(key))) localStorage.removeItem(key);
  } catch (error) {
    console.error("Could not clear this device's guest copies:", error);
  }
}

export const forgetGuestCopies = () => forget(isMoved);

/** The account was deleted, and everything this device kept for it goes too. */
export const forgetEverything = () => forget((key) => key.startsWith("rl:"));

/** The set-up answers became a plan in the account. A check done on this device stays. */
export const forgetDrafts = () => forget((key) => key.startsWith(DRAFT));
