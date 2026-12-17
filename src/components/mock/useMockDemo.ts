import { useCallback, useEffect, useReducer, useRef, type RefObject } from "react";
import { initialMock, mockReducer, START_SECONDS, type Connection, type MockAction } from "./mockDemo";

const TOAST_MS = 4000;
export const VERDICT = "[data-verdict]";

/** The connection demo runs itself: lost, reconnecting, back, and the banner leaves. */
const NEXT: Record<Connection, { after: number; action: MockAction }> = {
  offline: { after: 4000, action: { type: "connection", to: "reconnecting" } },
  reconnecting: { after: 800, action: { type: "connection", to: "online" } },
  online: { after: 2200, action: { type: "hideBanner" } },
};

/**
 * The state of the demo, its clock and its timers. The clock counts to a fixed moment, so it stays
 * honest while it is paused off screen or in a hidden tab.
 */
export function useMockDemo(root: RefObject<HTMLElement | null>, isRunning: boolean) {
  const [state, dispatch] = useReducer(mockReducer, initialMock);
  const { connection, isBannerOpen, isToastOpen, phase } = state;
  const deadline = useRef<number>(undefined);
  const focusNext = useRef<string>(undefined);

  /** `focus` names what takes the focus once the change is on screen. */
  const send = useCallback((action: MockAction, focus?: string) => {
    focusNext.current = focus;
    dispatch(action);
  }, []);

  useEffect(() => {
    if (!focusNext.current) return;
    root.current!.querySelector<HTMLElement>(focusNext.current)?.focus({ preventScroll: true });
    focusNext.current = undefined;
  }, [root, state]);

  const isTicking = isRunning && phase !== "submitted";
  useEffect(() => {
    if (!isTicking) return;
    deadline.current ??= Date.now() + START_SECONDS * 1000;
    let timer: number;
    const tick = () => {
      const left = Math.max(0, deadline.current! - Date.now());
      // Time up closes whatever had the focus, so it moves on as it does after a submit.
      if (left === 0 && root.current!.contains(document.activeElement)) focusNext.current = VERDICT;
      dispatch({ type: "tick", timeLeft: Math.ceil(left / 1000) });
      timer = window.setTimeout(tick, left % 1000 || 1000);
    };
    tick();
    return () => window.clearTimeout(timer);
  }, [root, isTicking]);

  useEffect(() => {
    if (!isBannerOpen) return;
    const { after, action } = NEXT[connection];
    const timer = window.setTimeout(() => dispatch(action), after);
    return () => window.clearTimeout(timer);
  }, [connection, isBannerOpen]);

  useEffect(() => {
    if (!isToastOpen) return;
    const timer = window.setTimeout(() => dispatch({ type: "hideToast" }), TOAST_MS);
    return () => window.clearTimeout(timer);
  }, [isToastOpen]);

  const jumpTo = (seconds: number) => {
    deadline.current = Date.now() + seconds * 1000;
    dispatch({ type: "tick", timeLeft: seconds });
  };
  const reset = () => {
    deadline.current = undefined;
    send({ type: "reset" }, "[aria-current]");
  };

  return { state, send, jumpTo, reset };
}

export type MockDemo = ReturnType<typeof useMockDemo>;
