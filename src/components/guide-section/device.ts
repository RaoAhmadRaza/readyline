// This device's guide quick checks. Two keys per exam:
//   rl:guide-checks:<exam>  → { [checkId]: "right" | "wrong" }   checkId = "B2C-G014"        the contents ✓/✗
//   rl:guide-answers:<exam> → { [checkId]: { selected, result } }     restores a checked card on return; no result
//                                                                     while the answer waits for the connection
// Both survive blocked storage (private mode): reads give nothing, writes are skipped.
import { useMemo, useSyncExternalStore } from "react";
import type { CheckResult } from "@/components/question/types";

export type Mark = "right" | "wrong";
export type SavedAnswer = { selected: string[]; result: CheckResult };

const marksKey = (exam: string) => `rl:guide-checks:${exam}`;
const answersKey = (exam: string) => `rl:guide-answers:${exam}`;
const CHANGE = "rl:guide-checks-change";

function readObject(key: string): Record<string, unknown> {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? "null");
    return typeof value === "object" && value !== null && !Array.isArray(value) ? value : {};
  } catch {
    return {};
  }
}

function writeObject(key: string, value: Record<string, unknown>) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage blocked: the card still shows the result for this visit
  }
}

const isText = (value: unknown) => typeof value === "string";
const isTextList = (value: unknown) => Array.isArray(value) && value.every(isText);
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * Every field the card reads, so an old or hand-edited entry is dropped instead of breaking the page.
 * ponytail: a corrected question keeps showing the old saved verdict on this device; re-check saved answers
 * against the server on restore if questions start changing after launch.
 */
const isSaved = (value: unknown): value is SavedAnswer => {
  if (!isRecord(value) || !isTextList(value.selected) || !isRecord(value.result)) return false;
  const { correct, dontKnow, correctOptionIds, verdict, reasons, easyToMixUp, source, guide } = value.result;
  return (
    typeof correct === "boolean" &&
    typeof dontKnow === "boolean" &&
    isTextList(correctOptionIds) &&
    isText(verdict) &&
    isRecord(reasons) &&
    Object.values(reasons).every(isText) &&
    (easyToMixUp === undefined || isText(easyToMixUp)) &&
    isRecord(source) &&
    [source.title, source.url, source.checkedAt].every(isText) &&
    isRecord(guide) &&
    [guide.title, guide.href].every(isText)
  );
};

export function readSaved(exam: string, checkId: string): SavedAnswer | null {
  const value = readObject(answersKey(exam))[checkId];
  return isSaved(value) ? value : null;
}

export function saveAnswer(exam: string, checkId: string, saved: SavedAnswer) {
  writeObject(marksKey(exam), { ...readObject(marksKey(exam)), [checkId]: saved.result.correct ? "right" : "wrong" });
  writeObject(answersKey(exam), { ...readObject(answersKey(exam)), [checkId]: saved });
  window.dispatchEvent(new Event(CHANGE));
}

/** Kept before it's sent, so an answer checked offline isn't lost with the page. */
export function saveUnsent(exam: string, checkId: string, selected: string[]) {
  writeObject(answersKey(exam), { ...readObject(answersKey(exam)), [checkId]: { selected } });
}

export function readUnsent(exam: string, checkId: string): string[] | null {
  const value = readObject(answersKey(exam))[checkId];
  return isRecord(value) && isTextList(value.selected) && value.result === undefined ? (value.selected as string[]) : null;
}

/** "Try again": the card starts over. The ✓/✗ stays until the new answer replaces it. */
export function forgetAnswer(exam: string, checkId: string) {
  const rest = Object.entries(readObject(answersKey(exam))).filter(([id]) => id !== checkId);
  writeObject(answersKey(exam), Object.fromEntries(rest));
}

const subscribe = (onChange: () => void) => {
  window.addEventListener(CHANGE, onChange);
  window.addEventListener("storage", onChange); // another tab answered
  return () => {
    window.removeEventListener(CHANGE, onChange);
    window.removeEventListener("storage", onChange);
  };
};

/** The raw string, so the snapshot only changes when the stored marks do. */
const rawMarks = (exam: string) => {
  try {
    return localStorage.getItem(marksKey(exam)) ?? "";
  } catch {
    return "";
  }
};

/** Marks for this exam's quick checks. Empty on the server and during hydration, then this device's. */
export function useMarks(exam: string): Record<string, Mark> {
  const raw = useSyncExternalStore(subscribe, () => rawMarks(exam), () => "");
  return useMemo(() => {
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(raw || "null");
    } catch {
      return {};
    }
    if (!isRecord(parsed)) return {};
    return Object.fromEntries(Object.entries(parsed).filter((entry): entry is [string, Mark] => entry[1] === "right" || entry[1] === "wrong"));
  }, [raw]);
}
