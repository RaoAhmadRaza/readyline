"use client";

import Link from "next/link";
import { useState } from "react";
import { Spinner } from "@/components/question/icons";
import { daysWithMinutes, type Plan } from "@/lib/planBuilder";
import { dayMonth } from "./format";
import { AlertIcon } from "./icons";
import type { RebuildChange } from "./usePlan";

type Notice = Pick<Plan, "timeShort" | "mockShortfall">;

/**
 * Only when time is short or mocks don't fit. Keeps the last notice it showed, so it can collapse closed
 * (height, 200 ms) after a rebuild resolves it.
 */
export function TimeCheck({
  notice,
  isOpen,
  setupHref,
  onRebuild,
  onChangeTimes,
}: {
  notice: Notice;
  isOpen: boolean;
  setupHref: string;
  onRebuild: (change: RebuildChange) => Promise<boolean>;
  /** The saved plan (22) asks for other study days in a dialog, not in plan set-up. */
  onChangeTimes?: () => void;
}) {
  const [pending, setPending] = useState<"focus" | "date" | null>(null);
  const run = async (which: "focus" | "date", change: RebuildChange) => {
    setPending(which);
    await onRebuild(change);
    setPending(null);
  };
  const { timeShort, mockShortfall } = notice;

  return (
    <div className="pp-check-wrap" data-open={isOpen || undefined} inert={!isOpen}>
      <section className="pp-check" aria-labelledby="pp-check-title" aria-busy={pending !== null}>
        <h2 id="pp-check-title" className="sr-only">
          Time check
        </h2>
        {timeShort && (
          <div className="pp-check-row">
            <AlertIcon />
            <div className="pp-check-body">
              <p className="pp-check-text">
                This is tight. Your time covers about {timeShort.coveragePct}% of what we’d plan. Two choices:
              </p>
              <div className="pp-check-actions">
                <button type="button" className="pp-pill pp-pill-outline" disabled={pending !== null} onClick={() => run("focus", { mode: "focus" })}>
                  {pending === "focus" && <Spinner />}
                  Keep my date, focus on the biggest sections
                </button>
                <button
                  type="button"
                  className="pp-pill pp-pill-mint"
                  disabled={pending !== null}
                  onClick={() => run("date", { examDate: timeShort.suggestedDate })}
                >
                  {pending === "date" && <Spinner />}
                  Move my exam to {dayMonth(timeShort.suggestedDate)}
                </button>
              </div>
            </div>
          </div>
        )}
        {mockShortfall && (
          <div className="pp-check-row">
            <AlertIcon />
            <div className="pp-check-body">
              <p className="pp-check-text">
                Full mocks need 105 minutes in one sitting. {daysWithMinutes(mockShortfall.scheduled)}{" "}
                {mockShortfall.scheduled > 1 ? "have" : "has"} that in the two weeks before your reviews-only days.
              </p>
              <div className="pp-check-actions">
                {onChangeTimes ? (
                  <button type="button" className="pp-pill pp-pill-outline" aria-haspopup="dialog" onClick={onChangeTimes}>
                    Change my times
                  </button>
                ) : (
                  <Link href={setupHref} prefetch={false} className="pp-pill pp-pill-outline">
                    Change my times
                  </Link>
                )}
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
