import { useSyncExternalStore } from "react";
import { readExamState, type StateName } from "./deviceState";

const subscribe = (listener: () => void) => {
  window.addEventListener("storage", listener);
  return () => window.removeEventListener("storage", listener);
};

/** This device's state for the exam. "none" on the server and during hydration, so the HTML always matches. */
export const useExamState = (slug: string) =>
  useSyncExternalStore(subscribe, () => readExamState(slug).name, () => "none" as StateName);
