"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { postCheck } from "@/components/question/api";
import { QuestionCard } from "@/components/question/QuestionCard";
import type { QuestionPublic } from "@/components/question/types";
import { forgetAnswer, readSaved, saveAnswer, type SavedAnswer } from "./device";
import { useSection } from "./SectionClient";

/**
 * A topic's quick check: the shared card in its guide context (no "I don't know", progress or Next) with every
 * change instant. Checked through the same endpoint as everywhere else, so no answer is in the page. The answer
 * is kept on this device: it marks the contents and shows the card checked on the next visit.
 */
export function GuideQuickCheck({ question }: { question: QuestionPublic }) {
  const { exam, openReport } = useSection();
  const checkId = question.ref.replace(/^#/, "");
  const wrapper = useRef<HTMLDivElement>(null);
  /** A new key remounts the card, which reads `saved` only when it mounts. */
  const [card, setCard] = useState<{ key: number; saved: SavedAnswer | null }>({ key: 0, saved: null });
  const [isChecked, setIsChecked] = useState(false);

  // Before paint, and before the page's arrival scroll, so a restored card never moves the topic being jumped to.
  useLayoutEffect(() => {
    const saved = readSaved(exam, checkId);
    if (!saved) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- this device's answer only exists after hydration
    setCard(({ key }) => ({ key: key + 1, saved }));
    setIsChecked(true);
  }, [exam, checkId]);

  const check = async (selected: string[], dontKnow: boolean) => {
    const result = await postCheck(question.id, selected, dontKnow);
    saveAnswer(exam, checkId, { selected, result });
    setIsChecked(true);
    return result;
  };

  const tryAgain = () => {
    forgetAnswer(exam, checkId);
    setCard(({ key }) => ({ key: key + 1, saved: null }));
    setIsChecked(false);
    // The link disappears with the reset, so focus goes to the question.
    requestAnimationFrame(() => wrapper.current?.querySelector<HTMLElement>(".qc-text")?.focus());
  };

  const { saved } = card;
  return (
    <div ref={wrapper} className="gs-check">
      <QuestionCard
        key={card.key}
        question={question}
        context="guide"
        motion="none"
        onCheck={check}
        onNext={() => {}}
        onReport={openReport}
        initial={saved ? { phase: "done", selected: saved.selected, result: saved.result } : undefined}
      />
      {isChecked && (
        <button type="button" className="gs-link-button gs-try-again" onClick={tryAgain}>
          Try again
        </button>
      )}
    </div>
  );
}
