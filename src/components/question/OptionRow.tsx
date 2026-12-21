"use client";

import { Checkbox } from "@base-ui/react/checkbox";
import { Radio } from "@base-ui/react/radio";
import type { PointerEvent } from "react";
import { CheckIcon, CrossIcon, RuleOutIcon } from "./icons";
import { resultLabel, type OptionResult } from "./logic";
import type { QuestionOption } from "./types";

type Props = {
  option: QuestionOption;
  letter: string;
  isMulti: boolean;
  isSelected: boolean;
  isRuledOut: boolean;
  isLocked: boolean;
  /** Set after checking. */
  result?: OptionResult;
  onPointerPick: (id: string, event: PointerEvent) => void;
  onRuleOut: (id: string) => void;
};

function ResultBadge({ result, isChosen }: { result: OptionResult; isChosen: boolean }) {
  const isCorrect = result === "correct";
  return (
    <span className="qc-result-badge" aria-hidden="true">
      <span className="qc-result-icon" data-ok={isCorrect || undefined}>
        {isCorrect ? <CheckIcon /> : <CrossIcon />}
      </span>
      {isCorrect ? (isChosen ? "Correct · Your answer" : "Correct") : "Your answer"}
      <span className="qc-result-divider" />
    </span>
  );
}

export function OptionRow({ option, letter, isMulti, isSelected, isRuledOut, isLocked, result, onPointerPick, onRuleOut }: Props) {
  const Root = isMulti ? Checkbox.Root : Radio.Root;
  const showsResultBadge = result === "correct" || result === "chosen-wrong";

  return (
    <div
      className="qc-option"
      data-selected={isSelected || undefined}
      data-ruled-out={isRuledOut || undefined}
      data-result={result}
    >
      <Root
        value={option.id}
        readOnly={isLocked}
        data-option-id={option.id}
        className="qc-option-hit"
        aria-label={result ? resultLabel(letter, option.text, result, isSelected) : undefined}
        onPointerDown={(event: PointerEvent) => onPointerPick(option.id, event)}
      >
        {showsResultBadge ? (
          <ResultBadge result={result} isChosen={isSelected} />
        ) : (
          <span className="qc-badge" data-square={isMulti || undefined} aria-hidden={result ? true : undefined}>
            {letter}
          </span>
        )}
        <span className="qc-option-text" data-code={option.isCode || undefined}>
          <span className="qc-strike">{option.text}</span>
        </span>
      </Root>
      <button
        type="button"
        className="qc-ruleout"
        aria-label={`Rule out ${letter}`}
        aria-pressed={isRuledOut}
        tabIndex={-1} // X rules out from the keyboard; Tab goes options → I don't know → Check
        onClick={() => onRuleOut(option.id)}
      >
        <RuleOutIcon />
      </button>
    </div>
  );
}
