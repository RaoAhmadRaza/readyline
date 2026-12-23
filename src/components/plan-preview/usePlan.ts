"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { noteFailure } from "@/components/offline/connection";
import { parseInputs, todayIn, type PlanInputs } from "@/components/plan/logic";
import { draftKey, readCheck, writeDraft, writePlan, type StoredPlan } from "@/components/plan/storage";
import type { Plan, PlanMode } from "@/lib/planBuilder";
import { planKey } from "@/lib/progress";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type RebuildChange = { mode?: PlanMode; examDate?: string; fromToday?: true };

/** Our own API, but still checked: a malformed reply must not crash the page. */
const isPlan = (value: unknown): value is Plan =>
  typeof value === "object" &&
  value !== null &&
  typeof (value as Plan).id === "string" &&
  typeof (value as Plan).examDate === "string" &&
  Array.isArray((value as Plan).days) &&
  Array.isArray((value as Plan).weekSummaries);

function readStored(exam: string): (StoredPlan & PlanInputs) | null {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(planKey(exam)) ?? "null");
    const inputs = parseInputs(raw);
    const planId = (raw as { planId?: unknown } | null)?.planId;
    return inputs && typeof planId === "string" ? { ...(raw as StoredPlan), ...inputs } : null;
  } catch {
    return null;
  }
}

/** The mock server forgets plans on restart: rebuild from this device's answers and check. */
async function recreate(exam: string, stored: StoredPlan & PlanInputs) {
  const response = await fetch("/api/plan", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      exam,
      checkSessionId: stored.checkSessionId,
      check: readCheck(exam),
      examDate: stored.noDate ? null : stored.examDate,
      minutesByWeekday: stored.minutes,
      timeZone: stored.timeZone,
      today: todayIn(stored.timeZone),
    }),
  });
  if (!response.ok) return null;
  const { planId, planUrl } = (await response.json()) as { planId?: unknown; planUrl?: unknown };
  if (typeof planId !== "string" || typeof planUrl !== "string" || !planUrl.startsWith(`/exams/${exam}/`)) return null;
  writePlan(exam, { ...stored, planId, planUrl, createdAt: new Date().toISOString() });
  history.replaceState(null, "", planUrl);
  const again = await fetch(`/api/plan/${planId}`, { cache: "no-store" });
  const data = (await again.json()) as { plan?: unknown };
  return again.ok && isPlan(data.plan) ? data.plan : null;
}

/** Saves a new exam date on this device too, so setup and the continue banner agree with the plan. */
function storeDate(exam: string, examDate: string) {
  const stored = readStored(exam);
  if (stored) writePlan(exam, { ...stored, examDate, noDate: false });
  try {
    const draft = parseInputs(JSON.parse(localStorage.getItem(draftKey(exam)) ?? "null"));
    if (draft) writeDraft(exam, { ...draft, examDate, noDate: false });
  } catch {
    // storage blocked: the server copy still has the date
  }
}

/** Loads this guest's plan, sends visitors without one to setup, and rebuilds in place. */
export function usePlan(exam: string) {
  const router = useRouter();
  const [plan, setPlan] = useState<Plan | null>(null);
  const [isFailed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let isCancelled = false;
    const load = async () => {
      const stored = readStored(exam);
      const fromUrl = new URLSearchParams(location.search).get("plan");
      const id = fromUrl && UUID.test(fromUrl) ? fromUrl : stored?.planId;
      if (!id) return router.replace(`/exams/${exam}/plan`);
      const response = await fetch(`/api/plan/${id}`, { cache: "no-store" });
      const data = (await response.json()) as { plan?: unknown; redirect?: unknown };
      if (response.status === 409 && data.redirect === "/home#plan") return router.replace("/home#plan");
      const found = response.ok && isPlan(data.plan) ? data.plan : stored ? await recreate(exam, stored) : null;
      if (isCancelled) return;
      if (!found) return router.replace(`/exams/${exam}/plan`);
      setPlan(found);
    };
    load().catch((error: unknown) => {
      console.error("[plan preview] load failed", error);
      noteFailure(error);
      if (!isCancelled) setFailed(true);
    });
    return () => {
      isCancelled = true;
    };
  }, [exam, router, attempt]);

  const retry = useCallback(() => {
    setFailed(false);
    setAttempt((n) => n + 1);
  }, []);

  /** Resolves true when the plan changed; the caller keeps the old plan on screen otherwise. */
  const rebuild = useCallback(
    async (change: RebuildChange) => {
      if (!plan) return false;
      const timeZone = readStored(exam)?.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
      try {
        const response = await fetch(`/api/plan/${plan.id}/rebuild`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...change, today: todayIn(timeZone) }),
        });
        const data = (await response.json()) as { plan?: unknown };
        if (!response.ok || !isPlan(data.plan)) throw new Error(`Rebuild failed with status ${response.status}`);
        if (change.examDate) storeDate(exam, change.examDate);
        setPlan(data.plan);
        return true;
      } catch (error) {
        console.error("[plan preview] rebuild failed", error);
        noteFailure(error);
        return false;
      }
    },
    [exam, plan],
  );

  return { plan, isFailed, retry, rebuild };
}
