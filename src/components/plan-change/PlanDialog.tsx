"use client";

import "@/components/question/question.css";
import "@/components/plan/plan.css";
import "./plan-change.css";
import { useRef, useState, type FormEvent, type ReactNode, type RefObject } from "react";
import { AppDialog } from "@/components/app-dialog/AppDialog";
import { SendTrouble } from "@/components/app-dialog/SendTrouble";
import { sendJson, useSending } from "@/components/app-dialog/useSending";
import { DateQuestion } from "@/components/plan/DateQuestion";
import { validateDate, type DateErrorCode, type MinutesByDay } from "@/components/plan/logic";
import { TimeQuestion } from "@/components/plan/TimeQuestion";
import type { PlanOf } from "./types";
import { useStudyDays } from "./useStudyDays";
import { WhatChanges } from "./WhatChanges";

type DialogProps = { of: PlanOf; isOpen: boolean; onClose: () => void; onSaved: () => void };
type Sending = ReturnType<typeof useSending>;
type FormProps = DialogProps & { sending: Sending };

type FrameProps = FormProps & {
  /** The new answer as JSON, or null while it can't be saved as it is or nothing is different. */
  asked: string | null;
  /** Shows what is missing. False: don't send yet. */
  check: () => boolean;
  onRefused?: (body: Record<string, unknown>) => boolean;
  formRef: RefObject<HTMLFormElement | null>;
  children: ReactNode;
};

const UNPROCESSABLE = 422;

function Frame({ of, sending, asked, check, onRefused, onClose, onSaved, formRef, children }: FrameProps) {
  const { isOffline, isSending, hasFailed, run } = sending;
  function submit(event: FormEvent) {
    event.preventDefault();
    if (!check()) return;
    if (!asked) return onClose(); // the same answer as before
    void run(
      async () => {
        await sendJson("PUT", "/api/account/plan", { ...JSON.parse(asked), ...of });
        onSaved();
      },
      (status, body) => status === UNPROCESSABLE && (onRefused?.(body) ?? false),
    );
  }
  return (
    <form ref={formRef} onSubmit={submit} noValidate>
      {children}
      <WhatChanges of={of} asked={asked} />
      <SendTrouble isOffline={isOffline} hasFailed={hasFailed} offline="Connect to change your plan." failed="Couldn't save. Try again." />
      <div className="app-dialog-choices" data-pair="">
        <button type="button" className="app-dialog-button" onClick={() => !isSending && onClose()}>
          Keep my plan
        </button>
        <button type="submit" className="app-dialog-button" data-mint="" aria-busy={isSending} aria-disabled={isOffline || undefined}>
          {isSending ? "Saving…" : "Save changes"}
        </button>
      </div>
    </form>
  );
}

type DateStart = { examDate: string | null; today: string; /** Opened to add the first date: "No date yet" starts without its tick. */ isAdding?: boolean };

function DateForm({ start, ...props }: FormProps & { start: DateStart }) {
  const { today } = start;
  const [examDate, setExamDate] = useState(start.examDate);
  const [noDate, setNoDate] = useState(start.examDate === null && !start.isAdding);
  const [error, setError] = useState<DateErrorCode | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const form = useRef<HTMLFormElement>(null);

  const chosen = noDate ? null : examDate;
  const problem = validateDate(chosen, noDate, today);
  const asked = problem === null && chosen !== start.examDate ? JSON.stringify({ examDate: chosen }) : null;

  function change(next: string | null, isWithout: boolean) {
    setExamDate(next);
    setNoDate(isWithout);
    // An error goes as soon as the date is right; a new one never appears while typing.
    if (validateDate(next, isWithout, today) === null) setError(null);
  }
  function check() {
    const isSame = chosen === start.examDate && (noDate || chosen !== null);
    setError(isSame ? null : problem);
    if (isSame || !problem) return true;
    input.current?.focus();
    return false;
  }
  return (
    <Frame {...props} asked={asked} check={check} formRef={form} onRefused={(body) => {
      const code = (body.errors as { date?: DateErrorCode | null } | undefined)?.date ?? null;
      setError(code);
      return code !== null;
    }}>
      <DateQuestion
        examDate={examDate}
        noDate={noDate}
        today={today}
        error={error}
        inputRef={input}
        autoFocus={false}
        onDate={(next) => change(next, noDate)}
        onBlur={() => {}}
        onNoDate={(isTicked) => change(isTicked ? null : start.examDate, isTicked)}
      />
    </Frame>
  );
}

function DaysForm({ start, ...props }: FormProps & { start: MinutesByDay }) {
  const form = useRef<HTMLFormElement>(null);
  const days = useStudyDays(start, form);
  const isSame = JSON.stringify(days.minutes) === JSON.stringify(start);
  return (
    <Frame {...props} asked={days.isValid && !isSame ? JSON.stringify({ minutes: days.minutes }) : null} check={days.check} formRef={form}>
      <TimeQuestion {...days.props} />
    </Frame>
  );
}

/** "When is your exam?" from plan set-up, with what the new date moves. */
export function ChangeDate({ start, ...props }: DialogProps & { start: DateStart }) {
  const sending = useSending();
  return (
    <AppDialog title="Change my exam date" isTitleHidden isOpen={props.isOpen} isBusy={sending.isSending} onClose={props.onClose}>
      <DateForm {...props} sending={sending} start={start} />
    </AppDialog>
  );
}

/** "How much time do you have each day?" from plan set-up, with what the new days move. */
export function ChangeDays({ start, ...props }: DialogProps & { start: MinutesByDay }) {
  const sending = useSending();
  return (
    <AppDialog title="Change my study days" isTitleHidden isOpen={props.isOpen} isBusy={sending.isSending} onClose={props.onClose}>
      <DaysForm {...props} sending={sending} start={start} />
    </AppDialog>
  );
}
