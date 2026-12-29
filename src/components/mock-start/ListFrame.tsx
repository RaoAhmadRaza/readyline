"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, useTransition, type ReactNode } from "react";

/** React runs effects twice in development; a real absence is longer. */
const AWAY_MS = 1000;

type Frame = {
  /** Asks the server again. A second call while one is running does nothing. */
  refresh: () => void;
  /** The server refused to start this mock: something changed since the page was read. */
  tellOutOfDate: () => void;
  forgetOutOfDate: () => void;
  isRefreshing: boolean;
};
const FrameContext = createContext<Frame | null>(null);
export const useListFrame = () => useContext(FrameContext)!;

const canReachServer = () =>
  fetch("/api/health", { method: "HEAD", cache: "no-store" }).then(
    ({ ok }) => ok,
    () => false,
  );

type ListFrameProps = { className: string; head: ReactNode; foot: ReactNode; children: ReactNode };

/** The page around the list. It outlives every refresh, so it holds what must survive one: the message and the focus. */
export function ListFrame({ className, head, foot, children }: ListFrameProps) {
  const router = useRouter();
  const root = useRef<HTMLElement>(null);
  const [isOutOfDate, setIsOutOfDate] = useState(false);
  const [isRefreshing, startRefresh] = useTransition();
  const isAsking = useRef(false);
  const hadFocus = useRef(false);
  const leftAt = useRef(0);

  const refresh = useCallback(async () => {
    if (isAsking.current) return;
    isAsking.current = true;
    hadFocus.current = document.activeElement !== document.body;
    // Offline, a refresh would swap this page for the browser's error page.
    const isReachable = await canReachServer();
    isAsking.current = false;
    if (isReachable) startRefresh(() => router.refresh());
  }, [router]);

  // The button that had the focus may be gone with the old card.
  useEffect(() => {
    if (isRefreshing || !hadFocus.current) return;
    const frame = requestAnimationFrame(() => {
      hadFocus.current = false;
      if (document.activeElement === document.body) root.current?.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [isRefreshing]);

  // A mock may have started or finished elsewhere: read again when the learner comes back. Next keeps this page in
  // memory after they leave, and runs its effects again on return.
  useEffect(() => {
    if (leftAt.current && Date.now() - leftAt.current > AWAY_MS) void refresh();
    const onPageShow = ({ persisted }: PageTransitionEvent) => persisted && void refresh();
    window.addEventListener("focus", refresh);
    window.addEventListener("online", refresh);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      leftAt.current = Date.now();
      window.removeEventListener("focus", refresh);
      window.removeEventListener("online", refresh);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, [refresh]);

  useLayoutEffect(() => () => setIsOutOfDate(false), []);

  const frame = useMemo<Frame>(
    () => ({
      refresh: () => void refresh(),
      tellOutOfDate: () => setIsOutOfDate(true),
      forgetOutOfDate: () => setIsOutOfDate(false),
      isRefreshing,
    }),
    [refresh, isRefreshing],
  );

  return (
    <main ref={root} className={className}>
      <div className="mock-start-in">
        {head}
        <p role="status" className="mock-start-out-of-date">
          {isOutOfDate && !isRefreshing && "This page was out of date. It's up to date now."}
        </p>
        <FrameContext value={frame}>{children}</FrameContext>
        {foot}
      </div>
    </main>
  );
}
