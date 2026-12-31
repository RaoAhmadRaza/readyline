"use client";

import { useEffect, useEffectEvent, useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { ChevronUpIcon } from "@/components/mock-exam/icons";
import { sendWhenConnected } from "@/components/offline/connection";
import { BookmarkIcon } from "@/components/question/icons";
import { QuestionCard } from "@/components/question/QuestionCard";
import { RichText } from "@/components/question/RichText";
import { putSaved } from "./api";
import { Empty } from "./Empty";
import type { SavedView } from "./types";

const UNDO_MS = 10_000;
const noop = () => {};

/** Saved again later is a new entry, with a new time. */
export const entryOf = ({ id, savedAt }: Pick<SavedView, "id" | "savedAt">) => `${id} ${savedAt}`;

type RowProps = {
  exam: string;
  row: SavedView;
  isRemoved: boolean;
  onRemoved: (isRemoved: boolean) => void;
  onGone: (hadFocus: boolean) => void;
};

function Row({ exam, row, isRemoved, onRemoved, onGone }: RowProps) {
  const { id, question, savedAt, detail, result } = row;
  const [isOpen, setIsOpen] = useState(false);
  const [trouble, setTrouble] = useState("");
  const root = useRef<HTMLLIElement>(null);
  /** One change after the other, so a quick Undo can't overtake the removal. */
  const queue = useRef(Promise.resolve());
  const region = useId();

  const leave = useEffectEvent(() => onGone(root.current!.contains(document.activeElement)));
  useEffect(() => {
    if (!isRemoved) return;
    const timer = setTimeout(leave, UNDO_MS);
    return () => clearTimeout(timer);
  }, [isRemoved]);

  function change(toRemoved: boolean) {
    setTrouble("");
    setIsOpen(false);
    onRemoved(toRemoved);
    queue.current = queue.current.then(() =>
      sendWhenConnected(() => putSaved(exam, id, toRemoved ? null : savedAt), noop).then(noop, () => {
        onRemoved(!toRemoved);
        setTrouble(toRemoved ? "We couldn't remove it. Try again." : "We couldn't put it back. Try again.");
      }),
    );
  }

  const words = (
    <span className="reviews-words">
      <span className="reviews-text">
        <RichText text={question.text} />
      </span>{" "}
      <span className="reviews-detail">{detail}</span>
    </span>
  );

  return (
    <li ref={root} data-removed={isRemoved || undefined}>
      <div className="reviews-saved">
        {isRemoved ? (
          <p className="reviews-gone">Removed.</p>
        ) : result ? (
          <button type="button" className="reviews-open" aria-expanded={isOpen} aria-controls={isOpen ? region : undefined} onClick={() => setIsOpen(!isOpen)}>
            {words}
            <ChevronUpIcon />
          </button>
        ) : (
          <div className="reviews-open">{words}</div>
        )}
        {/* The same button in both states, so the focus stays on it. */}
        <button type="button" className="reviews-remove" onClick={() => change(!isRemoved)}>
          {isRemoved ? "Undo" : "Remove"}
          <span className="sr-only">: {question.text.replaceAll("`", "")}</span>
        </button>
      </div>
      <p role="status" className="reviews-trouble">
        {trouble || (isRemoved && <span className="sr-only">Removed. You can undo this for {UNDO_MS / 1000} seconds.</span>)}
      </p>
      {isOpen && result && !isRemoved && (
        <div id={region} role="region" aria-label="Explanation" className="reviews-explained">
          <QuestionCard
            question={question}
            context="practice"
            hideSection
            readOnly
            motion="none"
            nextLabel=""
            initial={{ phase: "done", selected: [], dontKnow: true, result }}
            onCheck={() => Promise.resolve(result)}
            onNext={noop}
          />
        </div>
      )}
    </li>
  );
}

export type Removals = Record<string, "undo" | "gone">;
type SavedProps = { exam: string; rows: SavedView[]; removals: Removals; onChange: (entry: string, state: "undo" | "gone" | null) => void };

export function Saved({ exam, rows, removals, onChange }: SavedProps) {
  const root = useRef<HTMLDivElement>(null);
  const shown = rows.filter((row) => removals[entryOf(row)] !== "gone");
  const count = shown.filter((row) => !removals[entryOf(row)]).length;

  function forget(row: SavedView, hadFocus: boolean) {
    const at = shown.indexOf(row);
    // The row must be gone from the page before the next one can take the focus.
    flushSync(() => onChange(entryOf(row), "gone"));
    if (!hadFocus) return;
    const buttons = root.current!.querySelectorAll<HTMLElement>(".reviews-remove");
    (buttons[Math.min(at, buttons.length - 1)] ?? root.current!.querySelector<HTMLElement>("h1"))?.focus({ preventScroll: true });
  }

  return (
    <div ref={root}>
      {shown.length === 0 ? (
        <Empty icon={<BookmarkIcon isFilled={false} />}>Press Save on any question to keep it here.</Empty>
      ) : (
        <>
          <h1 className="reviews-title" tabIndex={-1}>
            {count} saved {count === 1 ? "question" : "questions"}
          </h1>
          <ul className="reviews-card reviews-saved-list">
            {shown.map((row) => (
              <Row
                key={entryOf(row)}
                exam={exam}
                row={row}
                isRemoved={removals[entryOf(row)] === "undo"}
                onRemoved={(isRemoved) => onChange(entryOf(row), isRemoved ? "undo" : null)}
                onGone={(hadFocus) => forget(row, hadFocus)}
              />
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
