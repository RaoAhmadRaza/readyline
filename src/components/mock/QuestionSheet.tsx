import { useEffect, useRef, type KeyboardEvent } from "react";
import { question } from "../explained/explained.data";
import { AnswerOption } from "../reading/AnswerOption";
import { Triangle } from "./icons";
import { pad, QUESTION_COUNT, type Square } from "./mockDemo";
import { trapTab } from "./trapTab";

type Props = { square: Square; isOpen: boolean; onAnswer: (index: number) => void; onFlag: () => void; onTurn: (by: 1 | -1) => void; onClose: () => void };

// The shared answer row can also show a diagram and a reason. A mock gives no feedback, so neither is used.
const OPTIONS = question.options.map(({ label }) => ({ label, reason: "", diagram: { kind: "flow" as const, rows: [] } }));
const ignore = () => {};

/** One question, over the lower part of the panel. Every number shows the same sample question. */
export function QuestionSheet({ square, isOpen, onAnswer, onFlag, onTurn, onClose }: Props) {
  const sheet = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const options = sheet.current!.querySelector<HTMLElement>("input:checked") ?? sheet.current!.querySelector("input")!;
    options.focus({ preventScroll: true });
  }, [isOpen]);

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Escape") onClose();
    trapTab(event);
  };

  return (
    <div ref={sheet} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="mock-sheet-title" inert={!isOpen} data-open={isOpen || undefined} className="mock-sheet" onKeyDown={onKeyDown}>
      <div className="mock-sheet-content">
        <div className="mock-sheet-top">
          <p id="mock-sheet-title" className="mock-sheet-title">
            Question {pad(square.n)} of {QUESTION_COUNT}
          </p>
          <button type="button" aria-pressed={square.isFlagged} className="mock-flag" onClick={onFlag}>
            Flag
          </button>
        </div>
        <fieldset>
          <legend className="mock-question">{question.text}</legend>
          <div className="mock-options">
            {OPTIONS.map((option, i) => (
              <AnswerOption key={option.label} option={option} state="idle" name="mock-answer" isPicked={square.answer === i} onPick={() => onAnswer(i)} onPoint={ignore} onLeave={ignore} onFocus={ignore} />
            ))}
          </div>
        </fieldset>
        <div className="mock-sheet-bottom">
          <button type="button" className="mock-turn" onClick={() => onTurn(-1)}>
            <Triangle isBack /> Prev
          </button>
          <button type="button" className="mock-turn" onClick={() => onTurn(1)}>
            Next <Triangle />
          </button>
          <button type="button" className="mock-link mock-back" onClick={onClose}>
            Back to grid
          </button>
        </div>
      </div>
    </div>
  );
}
