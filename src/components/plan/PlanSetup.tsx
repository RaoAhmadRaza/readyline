"use client";

import "@/components/question/question.css";
import "./plan.css";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState, type FormEvent } from "react";
import { noteFailure } from "@/components/offline/connection";
import { planAction, type PlanActionState } from "./actions";
import { DateQuestion } from "./DateQuestion";
import { hasErrors, validate, type PlanErrors } from "./logic";
import { PlanGuard } from "./PlanGuard";
import { SubmitBar, TimeZoneLine } from "./PlanFooter";
import { readCheck, writePlan } from "./storage";
import { TimeQuestion } from "./TimeQuestion";
import { usePlanAnswers } from "./usePlanAnswers";

const INITIAL_ACTION: PlanActionState = { values: null, errors: null };

export function PlanSetup({ exam }: { exam: { slug: string } }) {
  const router = useRouter();
  const [actionState, formAction] = useActionState(planAction, INITIAL_ACTION);
  const { device, env, restored, inputs, today, message, formRef, showErrors, dateProps, timeProps, zoneProps } = usePlanAnswers(
    exam.slug,
    actionState,
  );
  const [isPending, setPending] = useState(false);
  // Next keeps this page when the learner moves on: Back must find a button that works.
  useEffect(() => () => setPending(false), []);
  const [hasFailed, setFailed] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isPending || !today) return;
    const errors = validate(inputs, today);
    if (hasErrors(errors)) return showErrors(errors);
    setPending(true);
    setFailed(false);
    try {
      const checkSessionId = device.check?.kind === "finished" ? device.check.sessionId : restored.planSessionId;
      const response = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          exam: exam.slug,
          checkSessionId,
          // The finished check this device holds; the mock server ranks the plan from it.
          check: readCheck(exam.slug),
          examDate: inputs.noDate ? null : inputs.examDate,
          minutesByWeekday: inputs.minutes,
          timeZone: inputs.timeZone,
          today,
        }),
      });
      const data: unknown = await response.json();
      if (response.status === 422 && typeof data === "object" && data !== null && "errors" in data) {
        setPending(false);
        return showErrors((data as { errors: PlanErrors }).errors);
      }
      const { planId, planUrl } = (data ?? {}) as { planId?: unknown; planUrl?: unknown };
      // Only a page of this exam: a reply must never send the learner elsewhere.
      if (!response.ok || typeof planId !== "string" || typeof planUrl !== "string" || !planUrl.startsWith(`/exams/${exam.slug}/`)) {
        throw new Error(`Plan build failed with status ${response.status}`);
      }
      writePlan(exam.slug, {
        ...inputs,
        planId,
        planUrl,
        checkSessionId,
        savedToAccount: false,
        saved: false,
        createdAt: new Date().toISOString(),
      });
      router.push(planUrl);
    } catch (error) {
      console.error("[plan setup]", error);
      noteFailure(error);
      setFailed(true);
      setPending(false);
    }
  };

  const check = device.check;
  if (check && check.kind !== "finished" && !restored.hasPlan) {
    return <PlanGuard exam={exam.slug} next={check.kind === "in_progress" ? check.next : null} />;
  }

  return (
    <>
      <form ref={formRef} className="plan-card" action={formAction} onSubmit={submit} noValidate>
        <input type="hidden" name="exam" value={exam.slug} />
        <DateQuestion {...dateProps} />
        <hr className="plan-rule" />
        <TimeQuestion {...timeProps} />
        <div className="plan-bottom">
          <SubmitBar label={restored.hasPlan ? "Update my plan" : "Build my plan"} isPending={isPending} hasFailed={hasFailed} />
          <p className="plan-no-account">No account needed to see it.</p>
          {env && <TimeZoneLine {...zoneProps} />}
        </div>
      </form>
      <p className="plan-sr" aria-live="polite">
        {message}
      </p>
    </>
  );
}
