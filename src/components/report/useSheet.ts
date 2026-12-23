import { useEffect, useRef, type PointerEvent, type RefObject } from "react";

const PHONE = "(max-width: 767.98px)";
/** Letting go past this share of the sheet's height closes it. */
const CLOSE_AT = 0.3;
/** ...or a flick at least this fast (px per ms). */
const FLICK = 0.6;
/** A finger that rested this long before letting go (ms) wasn't flicking. */
const REST = 100;

type Drag = { startY: number; lastY: number; lastAt: number; speed: number };

/** Phones: the header drags the sheet down, following the finger. `onDismiss` decides whether it really closes. */
export function useSheetDrag(popup: RefObject<HTMLDivElement | null>, onDismiss: () => boolean) {
  const drag = useRef<Drag | null>(null);
  const moveTo = (y: number) => popup.current?.style.setProperty("--report-drag", `${y}px`);

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0 || !matchMedia(PHONE).matches) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { startY: event.clientY, lastY: event.clientY, lastAt: event.timeStamp, speed: 0 };
    popup.current?.setAttribute("data-dragging", "");
  }
  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const { current } = drag;
    if (!current) return;
    const elapsed = Math.max(1, event.timeStamp - current.lastAt);
    drag.current = { ...current, lastY: event.clientY, lastAt: event.timeStamp, speed: (event.clientY - current.lastY) / elapsed };
    moveTo(Math.max(0, event.clientY - current.startY));
  }
  function end(event: PointerEvent<HTMLDivElement>) {
    const { current } = drag;
    if (!current || !popup.current) return;
    drag.current = null;
    popup.current.removeAttribute("data-dragging");
    const distance = current.lastY - current.startY;
    const isFlick = distance > 0 && current.speed > FLICK && event.timeStamp - current.lastAt < REST;
    const isFar = distance > popup.current.offsetHeight * CLOSE_AT || isFlick;
    // Closing carries on from the finger; anything else snaps back.
    if (event.type === "pointercancel" || !isFar || !onDismiss()) moveTo(0);
  }
  return { onPointerDown, onPointerMove, onPointerUp: end, onPointerCancel: end };
}

/** Phones: keeps the sheet, its buttons and the focused field above the on-screen keyboard. */
export function useAboveKeyboard(popup: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const update = () => {
      if (viewport.scale > 1.01) return; // pinched to read, not a keyboard
      const covered = Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop);
      popup.current?.style.setProperty("--report-keyboard", `${covered}px`);
      popup.current?.style.setProperty("--report-visible", `${viewport.height}px`);
      const field = document.activeElement;
      if (covered > 0 && field?.matches("textarea, input") && popup.current?.contains(field)) field.scrollIntoView({ block: "nearest" });
    };
    update();
    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);
    return () => {
      viewport.removeEventListener("resize", update);
      viewport.removeEventListener("scroll", update);
    };
  }, [popup]);
}
