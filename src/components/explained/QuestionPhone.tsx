"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { gsap, MOTION_OK, prefersReducedMotion, ScrollTrigger, useGSAP } from "@/lib/motion";
import { Sticker } from "../hero/Sticker";
import { CORRECT_INDEX, question } from "./explained.data";
import { CheckIcon, ExternalIcon, RetryIcon } from "./icons";
import { celebrateAnswer, createDemo } from "./motion/quiz";
import { PhoneShell } from "./PhoneShell";

type Answer = { choice: number; by: "demo" | "learner" };

const SPARKS = Array.from({ length: 6 }, (_, i) => i * 60);
const ARROW_STEPS: Record<string, number> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };

const resultOf = (index: number, answer: Answer | null) => {
  if (!answer) return undefined;
  if (index === CORRECT_INDEX) return "correct";
  return index === answer.choice ? "wrong" : undefined;
};

export function QuestionPhone() {
  const scope = useRef<HTMLDivElement>(null);
  const demo = useRef<gsap.core.Timeline>(undefined);
  const hasTakenOver = useRef(false);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [isDemoDone, setIsDemoDone] = useState(false);
  const [focusIndex, setFocusIndex] = useState(0);

  const isLocked = answer?.by === "learner";
  const correctLabel = question.options[CORRECT_INDEX].label;

  /** Any touch, click, key or focus inside the phone ends the demo for good. */
  const takeOver = () => {
    if (hasTakenOver.current) return;
    hasTakenOver.current = true;
    demo.current?.kill();
    gsap.set(scope.current!.querySelectorAll("[data-ripple]"), { clearProps: "all" });
    setAnswer(null);
  };

  const respond = (choice: number) => {
    if (isLocked) return;
    setFocusIndex(choice);
    setAnswer({ choice, by: "learner" });
  };

  const focusOption = (index: number) => {
    setFocusIndex(index);
    scope.current!.querySelectorAll<HTMLElement>("[role=radio]")[index].focus();
  };

  const retry = () => {
    setAnswer(null);
    focusOption(focusIndex); // this button is about to go, so hand focus back to the question
  };

  const moveFocus = (event: KeyboardEvent) => {
    const step = ARROW_STEPS[event.key];
    if (!step) return;
    event.preventDefault();
    const count = question.options.length;
    focusOption((focusIndex + step + count) % count);
  };

  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        const box = scope.current!.querySelector<HTMLElement>("[data-phone-box]")!;
        // No contextSafe here: ScrollTrigger already runs this inside the matchMedia context, and
        // nesting the two makes them contain each other, so cleanup never ends (stack overflow).
        const play = () => {
          if (hasTakenOver.current) return;
          demo.current = createDemo(scope.current!, {
            show: (choice) => setAnswer({ choice, by: "demo" }),
            reset: () => setAnswer(null),
            finish: () => setIsDemoDone(true),
          });
        };
        ScrollTrigger.create({
          trigger: box,
          start: () => (box.offsetHeight > window.innerHeight * 0.9 ? "center center" : "bottom bottom"),
          once: true,
          onEnter: play,
        });
        return () => demo.current?.kill();
      });
    },
    { scope },
  );

  useGSAP(
    () => {
      if (answer && !prefersReducedMotion()) celebrateAnswer(scope.current!, answer.choice);
    },
    { dependencies: [answer], scope, revertOnUpdate: true },
  );

  return (
    <div ref={scope} onPointerDownCapture={takeOver} onKeyDownCapture={takeOver} onFocusCapture={takeOver}>
      <PhoneShell
        name="question"
        sticker={
          <Sticker className="explained-sticker" rest={-14} peeled={-6}>
            <span>
              reason for
              <br />
              every option
            </span>
          </Sticker>
        }
      >
        <fieldset className="explained-quiz" data-answered={answer ? "" : undefined} data-locked={isLocked || undefined}>
          <legend id="explained-question" className="explained-question">
            {question.text}
          </legend>
          <div role="radiogroup" aria-labelledby="explained-question" className="explained-options" onKeyDown={moveFocus}>
            {question.options.map(({ label, reason }, i) => {
              const result = resultOf(i, answer);
              return (
                <div key={label} data-option className="explained-option-slot" style={{ "--i": i } as React.CSSProperties}>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={isLocked && answer.choice === i}
                    aria-disabled={isLocked || undefined}
                    tabIndex={i === focusIndex ? 0 : -1}
                    data-result={result}
                    data-chosen={answer?.choice === i || undefined}
                    className="explained-option"
                    onClick={() => respond(i)}
                  >
                    <span data-ripple className="explained-ripple" />
                    <span className="explained-radio" />
                    <span className="explained-option-text">
                      <span className="explained-option-label">{label}</span>
                      <span className="explained-reason">
                        <span>{reason}</span>
                      </span>
                    </span>
                    {result && (
                      <span data-badge className="explained-badge">
                        {result === "correct" ? "Correct" : "Not quite"}
                        {result === "correct" && (
                          <span className="relative">
                            <CheckIcon className="w-[1.1em]" />
                            <svg viewBox="-30 -30 60 60" className="explained-sparks" aria-hidden="true">
                              {SPARKS.map((angle) => (
                                <path key={angle} data-spark d="M0-17V-27" transform={`rotate(${angle})`} />
                              ))}
                            </svg>
                          </span>
                        )}
                      </span>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </fieldset>
        <div className="explained-source">
          <p>
            Source:{" "}
            <a href="#" target="_blank" rel="noopener" className="explained-source-link">
              official docs
              <ExternalIcon className="explained-source-icon" />
            </a>{" "}
            · checked {question.checkedOn}
          </p>
          {isLocked ? (
            <button type="button" className="explained-retry" onClick={retry}>
              Try again
              <RetryIcon className="explained-retry-icon" />
            </button>
          ) : (
            <span className="explained-hint">{isDemoDone ? "Your turn: tap any answer." : "Tap an answer"}</span>
          )}
        </div>
      </PhoneShell>
      <p role="status" className="sr-only">
        {isLocked && (answer.choice === CORRECT_INDEX ? `Correct. ${correctLabel}.` : `Not quite. The answer is ${correctLabel}.`)}
      </p>
    </div>
  );
}
