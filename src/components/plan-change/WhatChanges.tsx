"use client";

import { useEffect, useState } from "react";
import { sendJson } from "@/components/app-dialog/useSending";
import { AlertIcon } from "@/components/contact/icons";
import type { PlanChange } from "@/lib/planChanges";
import type { PlanOf } from "./types";

const WAIT_MS = 250;
const FAILED = "We can't show what changes right now. You can still save.";

type WhatChangesProps = {
  of: PlanOf;
  /** The new answer as JSON ({ examDate } or { minutes }), or null while nothing is different or something is missing. */
  asked: string | null;
};

/** What this answer would move, before it is saved. The server builds the plan, so this is exactly what saving does. */
export function WhatChanges({ of, asked }: WhatChangesProps) {
  const [shown, setShown] = useState<{ asked: string; changes: PlanChange[] | null } | null>(null);
  const { exam, sample } = of;

  useEffect(() => {
    if (!asked) return;
    const stop = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const { changes } = await sendJson<{ changes: PlanChange[] }>("PUT", "/api/account/plan", { ...JSON.parse(asked), exam, sample, preview: true }, stop.signal);
        setShown({ asked, changes });
      } catch (error) {
        if (stop.signal.aborted) return;
        console.error("[plan change: preview]", error);
        setShown({ asked, changes: null });
      }
    }, WAIT_MS);
    return () => {
      clearTimeout(timer);
      stop.abort();
    };
  }, [asked, exam, sample]);

  return (
    <div role="status">
      {asked && shown && (
        <div className="plan-change-box" data-old={shown.asked !== asked || undefined}>
          <h3 className="plan-change-heading">What changes</h3>
          {shown.changes?.map(({ text, isWarning }) => (
            <p key={text} className="plan-change-line">
              {isWarning && <AlertIcon />}
              <span>{text}</span>
            </p>
          )) ?? <p className="plan-change-line">{FAILED}</p>}
        </div>
      )}
    </div>
  );
}
