"use client";

import "@/components/question/question.css";
import "@/components/plan/plan.css";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { AlertIcon, CheckIcon } from "@/components/contact/icons";
import { sendWhenConnected } from "@/components/offline/connection";
import { DateQuestion } from "@/components/plan/DateQuestion";
import { validateDate, type DateErrorCode } from "@/components/plan/logic";
import type { SaveTo } from "./types";
import { isOutdated, put } from "./useSave";

type DateFormProps = {
  saveTo: SaveTo;
  today: string;
  /** Null: nothing chosen yet. */
  start: { examDate: string | null; noDate: boolean };
  note: string;
  onSaved?: () => void;
};

/** The date question of plan set-up. Saving it moves the plan, and the page reads itself again. */
export function DateForm({ saveTo, today, start, note, onSaved }: DateFormProps) {
  const router = useRouter();
  const [{ examDate, noDate }, setDate] = useState(start);
  const [error, setError] = useState<DateErrorCode | null>(null);
  const [status, setStatus] = useState<"saving" | "saved" | "failed" | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  function change(next: typeof start) {
    setDate(next);
    setStatus(null);
    // An error goes as soon as the date is right; a new one never appears while typing.
    if (validateDate(next.examDate, next.noDate, today) === null) setError(null);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (status === "saving") return;
    const problem = validateDate(examDate, noDate, today);
    setError(problem);
    if (problem) return inputRef.current?.focus();
    setStatus("saving");
    try {
      await sendWhenConnected(
        () => put(`/api/exam-day/${saveTo.exam}/date`, { examDate: noDate ? null : examDate, sample: saveTo.sample }),
        () => {},
      );
      setStatus("saved");
      onSaved?.();
      router.refresh();
    } catch (error) {
      console.error("[exam day: date]", error);
      if (isOutdated(error)) router.refresh();
      setStatus("failed");
    }
  }

  return (
    <form className="exam-day-date" onSubmit={submit} noValidate>
      <DateQuestion
        examDate={examDate}
        noDate={noDate}
        today={today}
        error={error}
        inputRef={inputRef}
        autoFocus={false}
        onDate={(next) => change({ examDate: next, noDate })}
        onBlur={() => {}}
        onNoDate={(isTicked) => change({ examDate: isTicked ? null : examDate, noDate: isTicked })}
      />
      <p className="exam-day-soft">{note}</p>
      <button type="submit" className="exam-day-button exam-day-wide" aria-busy={status === "saving"}>
        {status === "saving" ? "Saving…" : "Save my date"}
      </button>
      <div role="status" className="exam-day-save">
        {status === "saved" && (
          <p className="exam-day-saved">
            <CheckIcon /> Saved
          </p>
        )}
        {status === "failed" && (
          <p className="exam-day-failed">
            <AlertIcon />
            <span>
              <b>Couldn&apos;t save.</b> Try again.
            </span>
          </p>
        )}
      </div>
    </form>
  );
}
