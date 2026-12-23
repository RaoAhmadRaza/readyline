// What this device keeps: what was reported, how often, and reports still to be sent. Blocked storage never stops a report.
import { noteFailure, onReconnect } from "@/components/offline/connection";
import {
  addReported,
  afterAttempt,
  HOUR,
  outcomeOf,
  reportedRecently,
  type QueueItem,
  type Reported,
  type ReportPayload,
  type SendOutcome,
} from "./logic";

const QUEUE = "rl:report-queue";
const REPORTED = "rl:reported";
const SENDS = "rl:report-sends";
const TIMEOUT_MS = 10_000;
/** While the dialog itself is sending a report, the queue leaves it alone. */
const HOLD_MS = TIMEOUT_MS + 5_000;

function read(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null");
  } catch {
    return null; // blocked or damaged: the same as nothing saved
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

// ---------- "Reported" on the card, for 24 hours

function readReported(): Reported {
  const saved = read(REPORTED);
  if (typeof saved !== "object" || saved === null) return {};
  return Object.fromEntries(Object.entries(saved).filter(([, at]) => typeof at === "number")) as Reported;
}

const listeners = new Set<() => void>();
let shown: Reported | null = null;

/** Cards read this copy, so one changes only when `refreshReported` runs: after the dialog has closed. */
export const shownReported = () => (shown ??= reportedRecently(readReported(), Date.now()));
export function refreshReported() {
  shown = null;
  listeners.forEach((listener) => listener());
}
export function subscribeReported(listener: () => void) {
  const onVisible = () => !document.hidden && refreshReported();
  listeners.add(listener);
  window.addEventListener("storage", refreshReported);
  document.addEventListener("visibilitychange", onVisible);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", refreshReported);
    document.removeEventListener("visibilitychange", onVisible);
  };
}

export const wasReported = (key: string) => key in reportedRecently(readReported(), Date.now());
export const markReported = (key: string) => void write(REPORTED, addReported(readReported(), key, Date.now()));

// ---------- Reports in the last hour

export function recentSends(now = Date.now()): number[] {
  const saved = read(SENDS);
  return Array.isArray(saved) ? saved.filter((at): at is number => typeof at === "number" && now - at < HOUR) : [];
}
export const recordSend = (now = Date.now()) => void write(SENDS, [...recentSends(now), now]);

// ---------- The queue

/** Holds the queue when storage is blocked, so a report still goes while the page is open. */
let unsaved: QueueItem[] = [];

const isItem = (item: unknown): item is QueueItem => typeof (item as QueueItem | null)?.payload?.reportId === "string";

function readQueue(): QueueItem[] {
  const saved = read(QUEUE);
  const items = [...(Array.isArray(saved) ? saved.filter(isItem) : []), ...unsaved];
  return [...new Map(items.map((item) => [item.payload.reportId, item])).values()];
}

function writeQueue(items: QueueItem[]) {
  unsaved = write(QUEUE, items) ? [] : items;
}

const withoutId = (reportId: string) => readQueue().filter(({ payload }) => payload.reportId !== reportId);

export async function sendReport(payload: ReportPayload): Promise<SendOutcome> {
  if (!navigator.onLine) return "failed";
  try {
    const response = await fetch("/api/reports", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return outcomeOf(response.status);
  } catch (error) {
    noteFailure(error);
    return "failed"; // offline or too slow: the queue tries again
  }
}

/** Written down before the first attempt, so closing the tab halfway loses nothing. */
export const keep = (payload: ReportPayload) =>
  writeQueue([...withoutId(payload.reportId), { payload, tries: 0, nextAt: Date.now() + HOLD_MS }]);

/** Takes a report off the queue because the dialog still has it (too many, or an unknown code). */
export const letGo = (reportId: string) => writeQueue(withoutId(reportId));

/** Records one attempt: stored reports leave the queue, the rest wait longer each time. */
export function settle(reportId: string, outcome: SendOutcome) {
  const item = readQueue().find(({ payload }) => payload.reportId === reportId);
  if (!item) return;
  const next = afterAttempt(item, outcome, Date.now());
  if (next?.refused) console.error(`[report] The server refused report ${reportId}. It stays in ${QUEUE} and won't be sent again.`);
  writeQueue(next ? [...withoutId(reportId), next] : withoutId(reportId));
  schedule();
}

let timer: ReturnType<typeof setTimeout> | undefined;
let isFlushing = false;

function schedule() {
  clearTimeout(timer);
  const due = readQueue().filter(({ refused }) => !refused).map(({ nextAt }) => nextAt);
  if (due.length > 0) timer = setTimeout(() => void flushQueue(), Math.max(0, Math.min(...due) - Date.now()));
}

/** Sends what is due; `isBack` (page load, back online, tab shown again) skips the wait after a failure. */
export async function flushQueue(isBack = false) {
  if (isFlushing || !navigator.onLine) return; // coming back online calls this again
  isFlushing = true;
  try {
    for (const { payload, nextAt, tries, refused } of readQueue()) {
      const isDue = nextAt <= Date.now() || (isBack && tries > 0);
      if (!refused && isDue) settle(payload.reportId, await sendReport(payload));
    }
  } finally {
    isFlushing = false;
  }
  schedule();
}

export function watchQueue() {
  const onBack = () => void flushQueue(true);
  const onVisible = () => !document.hidden && onBack();
  onBack();
  const stop = onReconnect(onBack);
  document.addEventListener("visibilitychange", onVisible);
  return () => {
    stop();
    document.removeEventListener("visibilitychange", onVisible);
  };
}
