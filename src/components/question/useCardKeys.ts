import { useEffect, useEffectEvent, type RefObject } from "react";
import type { QuestionPublic } from "./types";

type Handlers = {
  question: QuestionPublic;
  onPick: (optionId: string) => void;
  onRuleOut: (optionId: string) => void;
  /** Only while the card shows its Flag button. */
  onFlag?: () => void;
  /** Only while the card shows its Save button. */
  onSave?: () => void;
  onEnter: (isRepeat: boolean) => void;
  onAnyKey: () => void;
};

const TEXT_ENTRY = "input, textarea, select, [contenteditable]:not([contenteditable='false']), [role='dialog']";

/**
 * 1–6 pick, X rules out the focused option, F flags (mock, practice), S saves (practice), ↑/↓ move (Base UI does it for one answer), Enter checks or goes on.
 * Listens on the page so keys work before anything is focused, but only one card answers: the one holding focus,
 * or the first card when focus is outside every card. Ignored while typing or inside a dialog.
 */
export function useCardKeys(card: RefObject<HTMLDivElement | null>, handlers: Handlers) {
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const target = event.target instanceof HTMLElement ? event.target : document.body;
    if (target.closest(TEXT_ENTRY)) return;
    const owner = target.closest(".qc-card") ?? document.querySelector(".qc-card");
    if (owner !== card.current || !card.current) return;
    handlers.onAnyKey();

    const { question } = handlers;
    const rows = [...card.current.querySelectorAll<HTMLElement>("[data-option-id]")];
    const focused = rows.findIndex((row) => row.contains(target));
    const { key } = event;

    if (/^[1-6]$/.test(key)) {
      const index = Number(key) - 1;
      if (!question.options[index]) return;
      event.preventDefault();
      handlers.onPick(question.options[index].id);
      rows[index].focus();
    } else if (key === "x" || key === "X") {
      if (focused < 0) return;
      event.preventDefault();
      handlers.onRuleOut(question.options[focused].id);
    } else if (key === "f" || key === "F") {
      if (!handlers.onFlag) return;
      event.preventDefault();
      if (!event.repeat) handlers.onFlag(); // holding F must not flicker the flag
    } else if (key === "s" || key === "S") {
      if (!handlers.onSave) return;
      event.preventDefault();
      if (!event.repeat) handlers.onSave();
    } else if ((key === "ArrowDown" || key === "ArrowUp") && question.mode === "multi" && focused >= 0) {
      event.preventDefault();
      rows[(focused + (key === "ArrowDown" ? 1 : -1) + rows.length) % rows.length].focus();
    } else if (key === "Enter") {
      // A focused link or button does its own thing.
      if (target.closest("a, button")) return;
      event.preventDefault();
      handlers.onEnter(event.repeat);
    }
  });

  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKeyDown(event);
    document.addEventListener("keydown", listener);
    return () => document.removeEventListener("keydown", listener);
  }, []);
}
