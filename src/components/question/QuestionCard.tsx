"use client";

import "./question.css";
import { CheckboxGroup } from "@base-ui/react/checkbox-group";
import { RadioGroup } from "@base-ui/react/radio-group";
import { useEffect, useEffectEvent, useId, useReducer, useRef, type PointerEvent } from "react";
import { questionTarget } from "@/components/report/logic";
import { openReport } from "@/components/report/ReportHost";
import { ActionRow } from "./ActionRow";
import { CodeBlock } from "./CodeBlock";
import { ExplanationPanel } from "./ExplanationPanel";
import {
  CONTEXT_RULES,
  INITIAL_STATE,
  isValidAnswer,
  letterOf,
  nextLabel as defaultNextLabel,
  optionResult,
  reducer,
  type CardState,
} from "./logic";
import { MetaRow } from "./MetaRow";
import { OptionRow } from "./OptionRow";
import { RichText } from "./RichText";
import type { CheckResult, QuestionContext, QuestionPublic } from "./types";
import { useCardKeys } from "./useCardKeys";

const SLOW_MS = 3000;
const OVER_LIMIT_MS = 2000;

export type QuestionCardProps = {
  question: QuestionPublic;
  /** Drives "I don't know", the Next label and the explanation. */
  context: QuestionContext;
  onCheck: (selected: string[], dontKnow: boolean) => Promise<CheckResult>;
  onNext: () => void;
  /** The mock has no Check button: it only saves the selection. */
  onChange?: (selected: string[]) => void;
  /** Question 10 of the check, where Next reads "See my result". */
  isLast?: boolean;
  /** Restores a card: a check resumed on this device, or a state in the playground. */
  initial?: Partial<CardState>;
  /** A checked question shown again (the check's back button): nothing can change. Pass the checked state in `initial`. */
  readOnly?: boolean;
  /** The check is waiting for the connection: says so under the Check button and keeps the selection. */
  pendingOffline?: boolean;
  /** "none": every change is instant (no pop, nudge or panel height), as on the study guide's reading pages. */
  motion?: "full" | "none";
  /** Overrides the context's Next label, e.g. "See my result" when this device already finished the check. "" hides it. */
  nextLabel?: string;
  /** One mono line under the Next button. */
  nextSubline?: string;
  /** Shows "Answer again" under the verdict; the parent resets the card. */
  onAnswerAgain?: () => void;
};

export function QuestionCard({
  question,
  context,
  onCheck,
  onNext,
  onChange,
  isLast,
  initial,
  readOnly = false,
  pendingOffline = false,
  motion = "full",
  nextLabel,
  nextSubline,
  onAnswerAgain,
}: QuestionCardProps) {
  const [state, dispatch] = useReducer(reducer, { ...INITIAL_STATE, ...initial });
  const card = useRef<HTMLDivElement>(null);
  const verdictRef = useRef<HTMLParagraphElement>(null);
  const isInFlight = useRef(false);
  const shouldFocusVerdict = useRef(false);
  const hasAutoRetried = useRef(false);
  /** The option a mouse already picked on pointer-down, so the click that follows doesn't pick it twice. */
  const pointerPick = useRef<string | null>(null);
  const id = useId();

  const rules = CONTEXT_RULES[context];
  const isMulti = question.mode === "multi";
  const isValid = isValidAnswer(state.selected, question);
  const isLocked = readOnly || state.phase === "checking" || state.phase === "done";
  const result = rules.hasExplanation && state.phase === "done" ? state.result : undefined;
  // After "I don't know", nothing counts as the learner's answer.
  const shown = state.phase === "done" && state.dontKnow ? [] : state.selected;
  const next = nextLabel ?? defaultNextLabel(context, isLast);

  const pick = (optionId: string) => !readOnly && dispatch({ type: "choose", id: optionId, question });
  const ruleOut = (optionId: string) => !readOnly && dispatch({ type: "ruleOut", id: optionId });

  async function runCheck(dontKnow: boolean) {
    if (readOnly || isInFlight.current || !rules.hasCheck || state.phase === "done") return;
    if (!dontKnow && !isValid) return;
    isInFlight.current = true;
    dispatch({ type: "checking", dontKnow });
    const slow = setTimeout(() => dispatch({ type: "slow" }), SLOW_MS);
    try {
      const checked = await onCheck(dontKnow ? [] : state.selected, dontKnow);
      shouldFocusVerdict.current = true;
      dispatch({ type: "done", result: checked });
    } catch {
      // The selection stays; the row under the button says what happened and offers "Try again".
      dispatch({ type: "failed" });
    } finally {
      clearTimeout(slow);
      isInFlight.current = false;
    }
  }

  useCardKeys(card, {
    question,
    onPick: pick,
    onRuleOut: ruleOut,
    onEnter: () => (state.phase === "done" ? next && onNext() : void runCheck(false)),
    onAnyKey: () => (pointerPick.current = null),
  });

  const reportChange = useEffectEvent(() => onChange?.(state.selected));
  useEffect(() => reportChange(), [state.selected]);

  useEffect(() => {
    if (state.phase !== "done" || !shouldFocusVerdict.current) return;
    shouldFocusVerdict.current = false;
    verdictRef.current?.focus();
  }, [state.phase]);

  useEffect(() => {
    if (!state.overLimit) return;
    const timer = setTimeout(() => dispatch({ type: "overLimitEnd" }), OVER_LIMIT_MS);
    return () => clearTimeout(timer);
  }, [state.overLimit]);

  // When the connection comes back after a failed check, try once more without being asked.
  const retryOnline = useEffectEvent(() => {
    if (hasAutoRetried.current) return;
    hasAutoRetried.current = true;
    void runCheck(state.dontKnow);
  });
  useEffect(() => {
    if (state.phase !== "failed") return;
    const onOnline = () => retryOnline();
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [state.phase]);

  const onPointerPick = (optionId: string, event: PointerEvent) => {
    // Touch waits for the tap, so scrolling past an option never picks it.
    if (event.button !== 0 || event.pointerType === "touch") return;
    pointerPick.current = optionId;
    window.addEventListener("pointerup", () => setTimeout(() => (pointerPick.current = null)), { once: true });
    pick(optionId);
  };

  /** Base UI reports keyboard and touch picks here; mouse picks already happened on pointer-down. */
  const onGroupChange = (optionId: string | undefined) => {
    if (!optionId) return;
    if (pointerPick.current === optionId) return;
    pick(optionId);
  };

  const textId = `${id}-text`;
  const chooseId = `${id}-choose`;
  const groupProps = {
    className: "qc-options",
    "aria-labelledby": textId,
    "aria-describedby": isMulti ? chooseId : undefined,
  };
  const rows = question.options.map((option, i) => (
    <OptionRow
      key={option.id}
      option={option}
      letter={letterOf(i)}
      isMulti={isMulti}
      isSelected={shown.includes(option.id)}
      isRuledOut={state.ruledOut.includes(option.id)}
      isLocked={isLocked}
      result={result && optionResult(option.id, result, shown)}
      onPointerPick={onPointerPick}
      onRuleOut={ruleOut}
    />
  ));

  return (
    <div ref={card} className="qc-card" data-phase={state.phase} data-context={context} data-readonly={readOnly || undefined} data-motion={motion === "none" ? "none" : undefined}>
      <MetaRow
        section={question.section}
        questionRef={question.ref}
        onReport={(button) => openReport(questionTarget(question, shown, context), button)}
      />
      {/* Focusable so a page that swaps questions can move focus here. */}
      <p id={textId} className="qc-text" tabIndex={-1}>
        <RichText text={question.text} />
      </p>
      {question.code && <CodeBlock code={question.code} />}

      {isMulti && (
        <p id={chooseId} key={state.overLimit} className="qc-choose" data-warn={state.overLimit > 0 || undefined} aria-live="polite">
          {state.overLimit > 0 ? (
            `You can choose ${question.choose}. Untick one first.`
          ) : (
            <>
              <strong>Choose {question.choose}</strong>
              <span className="qc-choose-count">
                {" "}
                · {state.selected.length} of {question.choose} chosen
              </span>
            </>
          )}
        </p>
      )}

      {isMulti ? (
        <CheckboxGroup
          {...groupProps}
          value={shown}
          onValueChange={(value) =>
            onGroupChange(value.find((x) => !state.selected.includes(x)) ?? state.selected.find((x) => !value.includes(x)))
          }
        >
          {rows}
        </CheckboxGroup>
      ) : (
        <RadioGroup {...groupProps} value={shown[0] ?? null} readOnly={isLocked} onValueChange={(value) => onGroupChange(value as string)}>
          {rows}
        </RadioGroup>
      )}

      {rules.hasCheck && (
        <ActionRow
          phase={state.phase}
          isSlow={state.isSlow}
          isOffline={pendingOffline}
          isValid={isValid}
          hasDontKnow={rules.hasDontKnow}
          hint={isMulti ? `Choose ${question.choose} answers first` : "Choose an answer first"}
          onCheck={() => void runCheck(false)}
          onDontKnow={() => void runCheck(true)}
          onRetry={() => void runCheck(state.dontKnow)}
        />
      )}

      {result && (
        <ExplanationPanel
          result={result}
          options={question.options}
          nextLabel={next}
          nextSubline={nextSubline}
          onNext={onNext}
          onAnswerAgain={onAnswerAgain}
          verdictRef={verdictRef}
        />
      )}
      <p className="sr-only" aria-live="polite">
        {result?.verdict}
      </p>
    </div>
  );
}
