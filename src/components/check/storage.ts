// This device's copy of the check. Every call survives blocked storage (private mode): it reports it and carries on.
import { parseMirror, parsePending } from "./machine";
import type { CheckSession, PendingAnswer } from "./types";

export const mirrorKey = (exam: string) => `rl:check:${exam}`;
/** Screen 2's key: the exam page banner and the exams list read `.check` from it. */
const summaryKey = (exam: string) => `rl:exam:${exam}`;
const GUEST_KEY = "rl:guest";

export function isStorageBlocked(): boolean {
  try {
    localStorage.setItem("rl:probe", "1");
    localStorage.removeItem("rl:probe");
    return false;
  } catch {
    return true;
  }
}

function read(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null");
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export const readMirror = (exam: string) => parseMirror(read(mirrorKey(exam)), exam);
/** An answer still to be confirmed stays beside the session until the session holds it. */
export function writeMirror(session: CheckSession, pending = readPending(session)) {
  return write(mirrorKey(session.exam), { ...session, pending: pending ?? undefined });
}
/** Written down before it's sent, so a crash, a reload or a lost connection can't lose a checked answer. */
export const readPending = (session: CheckSession): PendingAnswer | null => parsePending(read(mirrorKey(session.exam)), session);

type Summary = { status: CheckSession["status"]; answered: number; score?: number; topSection?: string };

/**
 * "Start over" on the exam page removes this device's copy and leaves the record of it: begin a new check. A damaged
 * copy is still there, so it doesn't count: the server has those answers.
 */
export function isStartedOver(exam: string): boolean {
  try {
    const data = read(summaryKey(exam)) as { check?: { status?: unknown } } | null;
    return localStorage.getItem(mirrorKey(exam)) === null && data?.check?.status === "in_progress";
  } catch {
    return false; // storage blocked
  }
}

/** Keeps question 1's part of the record and replaces the check's. */
export function writeSummary(exam: string, check: Summary): boolean {
  const data = read(summaryKey(exam));
  const rest = typeof data === "object" && data !== null ? data : {};
  return write(summaryKey(exam), { ...rest, check });
}

export const readGuest = () => {
  const value = read(GUEST_KEY);
  return typeof value === "string" ? value : null;
};
export const writeGuest = (guestId: string) => write(GUEST_KEY, guestId);
