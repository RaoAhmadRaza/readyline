"use client";

import { useState } from "react";
import { Spinner } from "@/components/question/icons";
import { dayMonth } from "./format";
import { CalendarIcon } from "./icons";
import type { RebuildChange } from "./usePlan";

/** A guest plan older than 7 days: offer to start it again from today. No guilt words. */
export function StaleBanner({ builtOn, onRebuild }: { builtOn: string; onRebuild: (change: RebuildChange) => Promise<boolean> }) {
  const [isPending, setPending] = useState(false);
  return (
    <section className="pp-stale" aria-label="Plan date">
      <CalendarIcon />
      <p className="pp-stale-text">This plan started on {dayMonth(builtOn)}. Rebuild from today?</p>
      <button
        type="button"
        className="pp-pill pp-pill-mint"
        disabled={isPending}
        onClick={async () => {
          setPending(true);
          await onRebuild({ fromToday: true });
          setPending(false);
        }}
      >
        {isPending && <Spinner />}
        Rebuild
      </button>
    </section>
  );
}
