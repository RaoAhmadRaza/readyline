// This device's copy of a mock: enough to lose nothing if the page closes. Never question text.
import type { NoticeMinutes } from "./logic";
import type { MockChange } from "./types";

export type LocalCopy = {
  /** Everything chosen here, so the copy is complete even if the server is slow. */
  answers: Record<number, string[]>;
  flagged: number[];
  current: number;
  unsent: MockChange[];
  isClockHidden: boolean;
  /** Notices already read out. */
  announced: NoticeMinutes[];
};

const keyOf = (attempt: string) => `rl:mock-exam:${attempt}`;

const isChange = (value: unknown): value is MockChange =>
  typeof (value as MockChange | null)?.n === "number" && typeof (value as MockChange).at === "number";

export function readCopy(attempt: string): Partial<LocalCopy> {
  try {
    const saved = JSON.parse(localStorage.getItem(keyOf(attempt)) ?? "null") as Partial<LocalCopy> | null;
    if (typeof saved !== "object" || saved === null) return {};
    return { ...saved, unsent: Array.isArray(saved.unsent) ? saved.unsent.filter(isChange) : [] };
  } catch {
    return {}; // blocked or damaged: the server's copy is enough
  }
}

export function writeCopy(attempt: string, copy: LocalCopy) {
  try {
    localStorage.setItem(keyOf(attempt), JSON.stringify(copy));
  } catch {
    // Storage blocked: the answers stay in memory and go to the server.
  }
}

export function removeCopy(attempt: string) {
  try {
    localStorage.removeItem(keyOf(attempt));
  } catch {}
}
