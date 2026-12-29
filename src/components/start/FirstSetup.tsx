"use client";

import "@/components/question/question.css";
import "@/components/plan/plan.css";
import "./start.css";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import { noteFailure } from "@/components/offline/connection";
import { DateQuestion, Reveal } from "@/components/plan/DateQuestion";
import { hasErrors, validate, type PlanErrors } from "@/components/plan/logic";
import { SubmitBar, TimeZoneLine } from "@/components/plan/PlanFooter";
import { readCheck } from "@/components/plan/storage";
import { TimeQuestion } from "@/components/plan/TimeQuestion";
import { usePlanAnswers } from "@/components/plan/usePlanAnswers";
import { MIGRATED } from "@/lib/afterLogin";
import { loginPath } from "@/lib/nextPath";
import { startAction, type StartState } from "./actions";
import { ExamChoice, type ExamCard } from "./ExamChoice";

const NOTHING_SENT: StartState = { exam: null, isExamMissing: false, values: null, errors: null };

type Props = {
  exams: ExamCard[];
  /** The exam we already know, or null: then nothing is selected. */
  knownExam: string | null;
  /** Exams whose finished check is in the account. */
  checkedExams: string[];
  /** The login that led here moved a check: home says so. */
  hasMovedCheck: boolean;
};

const startPath = (exam: string) => `/start?exam=${exam}`;

export function FirstSetup({ exams, knownExam, checkedExams, hasMovedCheck }: Props) {
  const router = useRouter();
  const [posted, formAction] = useActionState(startAction, NOTHING_SENT);
  const [exam, setExam] = useState(posted.exam ?? knownExam ?? "");
  const { inputs, today, device, env, message, formRef, moveTo, showErrors, dateProps, timeProps, zoneProps } = usePlanAnswers(exam, posted);
  const [isExamMissing, setExamMissing] = useState(posted.isExamMissing);
  const [isPending, setPending] = useState(false);
  const [hasFailed, setFailed] = useState(false);
  const examRef = useRef<HTMLInputElement>(null);
  // Next keeps this page when the learner moves on: Back must find a button that works.
  useEffect(() => () => setPending(false), []);
  const hasCheck = checkedExams.includes(exam) || device.check?.kind === "finished";

  const choose = (slug: string) => {
    moveTo(slug);
    setExam(slug);
    setExamMissing(false);
    // A reload keeps the choice, and with it this exam's draft.
    const url = new URL(window.location.href);
    url.searchParams.set("exam", slug);
    window.history.replaceState(null, "", url);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isPending || !today) return;
    const errors = validate(inputs, today);
    if (!exam || hasErrors(errors)) {
      setExamMissing(!exam);
      showErrors(errors, !!exam);
      if (!exam) examRef.current?.focus();
      return;
    }
    setPending(true);
    setFailed(false);
    try {
      const response = await fetch("/api/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          exam,
          check: readCheck(exam),
          examDate: inputs.noDate ? null : inputs.examDate,
          minutesByWeekday: inputs.minutes,
          timeZone: inputs.timeZone,
          today,
        }),
      });
      // The session ended meanwhile. The draft is still on this device afterwards.
      if (response.status === 401) return window.location.assign(loginPath(startPath(exam)));
      if (response.status === 422) {
        setPending(false);
        return showErrors(((await response.json()) as { errors: PlanErrors }).errors);
      }
      if (!response.ok) throw new Error(`Plan build failed with status ${response.status}`);
      // "1" welcomes the check and plan; "plan" only clears this device's draft.
      router.push(`/home?${MIGRATED}=${hasMovedCheck ? "1" : "plan"}#plan`);
    } catch (error) {
      console.error("[first set-up]", error);
      noteFailure(error);
      setFailed(true);
      setPending(false);
    }
  };

  return (
    <>
      <form ref={formRef} className="plan-card" action={formAction} onSubmit={submit} noValidate>
        <ExamChoice
          exams={exams}
          value={exam}
          hasError={isExamMissing}
          autoFocus={posted.isExamMissing}
          firstRef={examRef}
          onChoose={choose}
        />
        <hr className="plan-rule" />
        <DateQuestion {...dateProps} />
        <hr className="plan-rule" />
        <TimeQuestion {...timeProps} />
        <div className="plan-bottom">
          <Reveal open={!!exam && !hasCheck}>
            <p className="start-no-check">No check yet, so your plan starts with the biggest sections.</p>
          </Reveal>
          <SubmitBar label="Make my plan" pendingLabel="Making your plan…" hasArrow={false} isPending={isPending} hasFailed={hasFailed}>
            <Link href={hasMovedCheck ? `/home?${MIGRATED}=check` : "/home"} prefetch={false} className="start-skip">
              Skip for now
            </Link>
          </SubmitBar>
          {env && <TimeZoneLine {...zoneProps} />}
        </div>
      </form>
      <p className="plan-sr" aria-live="polite">
        {message}
      </p>
    </>
  );
}
