import type { KeyboardEvent } from "react";

/** Keeps Tab inside an overlay. Its first and last stops have to be buttons. */
export const trapTab = (event: KeyboardEvent<HTMLElement>) => {
  if (event.key !== "Tab") return;
  const buttons = event.currentTarget.querySelectorAll<HTMLElement>("button:not(:disabled)");
  const [first, last] = [buttons[0], buttons[buttons.length - 1]];
  const [edge, other] = event.shiftKey ? [first, last] : [last, first];
  // Pressing empty space focuses the overlay itself, which comes before its first stop.
  const isBeforeFirst = event.shiftKey && document.activeElement === event.currentTarget;
  if (document.activeElement !== edge && !isBeforeFirst) return;
  event.preventDefault();
  other.focus();
};
