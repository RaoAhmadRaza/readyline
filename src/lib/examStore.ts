import { useSyncExternalStore } from "react";
import { exams, type Exam } from "@/data/exams";

const DEFAULT_EXAM = exams[0] as Exam;

let selected = DEFAULT_EXAM;
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

export const selectExam = (exam: Exam) => {
  selected = exam;
  listeners.forEach((listener) => listener());
};

/** The exam chosen in the hero. The whole page follows it. */
export const useSelectedExam = () => useSyncExternalStore(subscribe, () => selected, () => DEFAULT_EXAM);
