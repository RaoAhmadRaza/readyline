"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { getSnapshot, ONLINE, subscribe } from "@/components/offline/connection";
import { ReportHost } from "@/components/report/ReportHost";
import { AnswerList } from "./AnswerList";
import type { DoneView } from "./logic";
import { Moved } from "./Moved";
import { Score } from "./Score";
import { useLeftovers } from "./useLeftovers";

const noSubscribe = () => () => {};

/** The end of one practice set, or of a review session. */
export function PracticeDone({ set, view }: { set: string; view: DoneView }) {
  const { title, score, moved, tooFew, comesBack, next, again, rows, isOver, total } = view;
  const { state, retry } = useLeftovers(set, isOver);
  const isOffline = useSyncExternalStore(subscribe, getSnapshot, () => ONLINE).status === "offline";
  const isFromInside = useSyncExternalStore(noSubscribe, () => true, () => false);
  const [isArrival] = useState(isFromInside);
  const root = useRef<HTMLDivElement>(null);
  /** The set itself needs the connection. */
  const isBlocked = isOffline && !isOver;

  // The button that led here is on a page that is about to be hidden.
  useEffect(() => {
    if (isArrival && !root.current!.contains(document.activeElement)) root.current!.querySelector("h1")?.focus({ preventScroll: true });
  }, [isArrival]);

  if (state !== "none") {
    const isStuck = state === "failed" && !isOffline;
    return (
      <div ref={root} className="practice-done-in">
        <section className="practice-done-card practice-done-top">
          <div role="status">
            <h1 className="practice-done-title" tabIndex={-1}>
              Some answers are waiting to be checked.
            </h1>
          </div>
          <Score right={null} total={total} />
          <p className="practice-done-note">{isStuck ? "We couldn't send them. They are safe on this device." : "Your result shows here once they are."}</p>
          {isStuck && (
            <button type="button" className="practice-done-button" onClick={retry}>
              Try again
            </button>
          )}
        </section>
      </div>
    );
  }

  return (
    <div ref={root} className="practice-done-in">
      <section className="practice-done-card practice-done-top">
        <h1 className="practice-done-title" tabIndex={-1}>
          {title}
        </h1>
        {score && <Score {...score} />}
        {moved && <Moved {...moved} />}
        {tooFew && <p className="practice-done-note practice-done-few">{tooFew}</p>}
        {comesBack && <p className="practice-done-note">{comesBack}</p>}
        <Link
          href={next.href}
          className="practice-done-button"
          aria-disabled={isBlocked || undefined}
          aria-describedby={isBlocked ? "practice-done-continue" : undefined}
          // Following it offline opens the browser's error page.
          onClick={(event) => !isOver && (isOffline || !navigator.onLine) && event.preventDefault()}
        >
          {next.label}
        </Link>
        {!isOver && (
          <p id="practice-done-continue" role="status" className="practice-done-note">
            {isBlocked && "Connect to continue this set."}
          </p>
        )}
      </section>
      {rows.length > 0 && <AnswerList rows={rows} />}
      {again && (
        <Link href={again} className="practice-done-again">
          Practise again
        </Link>
      )}
      <ReportHost />
    </div>
  );
}
