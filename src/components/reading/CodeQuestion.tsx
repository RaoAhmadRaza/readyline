"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import type { CodeSample } from "@/data/codeSamples";
import { AnswerOption, type AnswerState } from "./AnswerOption";
import { WhatHappens } from "./WhatHappens";

type Props = {
  sample: CodeSample;
  picked: number | null;
  onPick: (index: number) => void;
  onReset: () => void;
};

const lowerFirst = (text: string) => text[0].toLowerCase() + text.slice(1);

const stateOf = (index: number, picked: number | null, correct: number): AnswerState => {
  if (picked === null) return "idle";
  if (index === correct) return "correct";
  return index === picked ? "wrong" : "revealed";
};

export function CodeQuestion({ sample, picked, onPick, onReset }: Props) {
  const fieldset = useRef<HTMLFieldSetElement>(null);
  const [preview, setPreview] = useState<number | null>(null);
  // The pointer still rests on the option that was just picked. Its preview waits until the pointer has left once.
  const restingOn = useRef<number | null>(null);

  const isAnswered = picked !== null;
  const correct = sample.options.findIndex((option) => option.isCorrect);
  const answer = lowerFirst(sample.options[correct].label);
  const result = !isAnswered ? "" : picked === correct ? `Correct: ${answer}.` : `Not quite. The answer is: ${answer}.`;

  const radios = () => [...fieldset.current!.querySelectorAll<HTMLInputElement>('input[type="radio"]')];
  const show = (index: number | null) => setPreview(isAnswered && index !== correct ? index : null);

  const pick = (index: number) => {
    if (isAnswered) return show(index);
    restingOn.current = fieldset.current!.querySelectorAll("[data-option]")[index].matches(":hover") ? index : null;
    setPreview(null);
    onPick(index);
  };

  // Arrows only move focus. Left alone, the browser would also select, which here means answering.
  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    const all = radios();
    const index = all.indexOf(event.target as HTMLInputElement);
    if (index < 0) return;
    if (step) {
      event.preventDefault();
      all[(index + step + all.length) % all.length].focus();
    } else if (event.key === "Enter") {
      event.preventDefault();
      pick(index);
    }
  };

  const reset = () => {
    radios()[0].focus({ preventScroll: true }); // first: focusing a wrong option asks for its preview
    setPreview(null);
    onReset();
  };

  return (
    <div data-question data-answered={isAnswered || undefined} className="reading-question">
      <fieldset
        ref={fieldset}
        onKeyDown={onKeyDown}
        onBlur={({ currentTarget, relatedTarget }) => !currentTarget.contains(relatedTarget) && setPreview(null)}
      >
        <legend className="reading-legend">{sample.question}</legend>
        <div className="reading-options">
          {sample.options.map((option, index) => (
            <AnswerOption
              key={option.label}
              option={option}
              name={`reading-${sample.id}`}
              state={stateOf(index, picked, correct)}
              isPicked={picked === index}
              onPick={() => pick(index)}
              onPoint={(event) => event.pointerType === "mouse" && restingOn.current !== index && show(index)}
              onLeave={() => {
                restingOn.current = null;
                setPreview(null);
              }}
              onFocus={() => show(index)}
            />
          ))}
        </div>
      </fieldset>
      <button type="button" className="reading-again" onClick={reset}>
        <u>Try again</u> <span aria-hidden="true">↺</span>
      </button>
      <p aria-live="polite" className="sr-only">
        {result}
      </p>
      <WhatHappens sample={sample} correct={correct} preview={preview} isOpen={isAnswered} />
    </div>
  );
}
