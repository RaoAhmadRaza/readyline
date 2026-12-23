"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { sendWhenConnected } from "@/components/offline/connection";
import { postCheck } from "@/components/question/api";
import { QuestionCard } from "@/components/question/QuestionCard";
import { sameChoice, type CardState } from "@/components/question/logic";
import type { QuestionPublic } from "@/components/question/types";
import { forgetAnswer, readSaved, readUnsent, saveAnswer, saveUnsent, type SavedAnswer } from "./device";
import { useSection } from "./SectionClient";

const checkedCard = ({ selected, result }: SavedAnswer): Partial<CardState> => ({ phase: "done", selected, result });

/**
 * A topic's quick check: the shared card in its guide context (no "I don't know", progress or Next) with every
 * change instant. Checked through the same endpoint as everywhere else, so no answer is in the page. The answer
 * is kept on this device: it marks the contents and shows the card checked on the next visit.
 */
export function GuideQuickCheck({ question }: { question: QuestionPublic }) {
  const { exam } = useSection();
  const checkId = question.ref.replace(/^#/, "");
  const wrapper = useRef<HTMLDivElement>(null);
  /** A new key remounts the card, which reads `initial` only when it mounts. */
  const [card, setCard] = useState<{ key: number; initial?: Partial<CardState> }>({ key: 0 });
  const [isChecked, setIsChecked] = useState(false);
  const [isWaiting, setIsWaiting] = useState(false);
  const restart = (initial?: Partial<CardState>) => setCard(({ key }) => ({ key: key + 1, initial }));

  // Before paint, and before the page's arrival scroll, so a restored card never moves the topic being jumped to.
  useLayoutEffect(() => {
    const saved = readSaved(exam, checkId);
    if (!saved) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- this device's answer only exists after hydration
    restart(checkedCard(saved));
    setIsChecked(true);
  }, [exam, checkId]);

  // An answer kept on an earlier visit is sent now. If that fails, the card shows it with "Try again".
  useEffect(() => {
    const selected = readUnsent(exam, checkId);
    if (!selected) return;
    let isCurrent = true;
    /** Still the one waiting: not answered again meanwhile. */
    const isWanted = () => isCurrent && sameChoice(readUnsent(exam, checkId) ?? [], selected);
    postCheck(question.id, selected, false).then(
      (result) => {
        if (!isWanted()) return;
        saveAnswer(exam, checkId, { selected, result });
        restart(checkedCard({ selected, result }));
        setIsChecked(true);
      },
      () => isWanted() && restart({ phase: "failed", selected }),
    );
    return () => {
      isCurrent = false;
    };
  }, [exam, checkId, question.id]);

  /** A new choice: the old one must never be sent later. (Empty is a card that just started.) */
  const dropOldUnsent = (selected: string[]) => {
    const unsent = readUnsent(exam, checkId);
    if (unsent && selected.length > 0 && !sameChoice(unsent, selected)) forgetAnswer(exam, checkId);
  };

  const check = async (selected: string[], dontKnow: boolean) => {
    saveUnsent(exam, checkId, selected);
    const result = await sendWhenConnected(() => postCheck(question.id, selected, dontKnow), setIsWaiting);
    saveAnswer(exam, checkId, { selected, result });
    setIsChecked(true);
    return result;
  };

  const tryAgain = () => {
    forgetAnswer(exam, checkId);
    restart();
    setIsChecked(false);
    // The link disappears with the reset, so focus goes to the question.
    requestAnimationFrame(() => wrapper.current?.querySelector<HTMLElement>(".qc-text")?.focus());
  };

  return (
    <div ref={wrapper} className="gs-check">
      <QuestionCard
        key={card.key}
        question={question}
        context="guide"
        motion="none"
        pendingOffline={isWaiting}
        onCheck={check}
        onNext={() => {}}
        initial={card.initial}
        onChange={dropOldUnsent}
      />
      {isChecked && (
        <button type="button" className="gs-link-button gs-try-again" onClick={tryAgain}>
          Try again
        </button>
      )}
    </div>
  );
}
