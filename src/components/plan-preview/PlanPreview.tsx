"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { daysBetween, todayIn } from "@/components/plan/logic";
import type { Plan } from "@/lib/planBuilder";
import { AccountOffer } from "./AccountOffer";
import { RestSummary } from "./RestSummary";
import { StaleBanner } from "./StaleBanner";
import { SummaryCard } from "./SummaryCard";
import { TimeCheck } from "./TimeCheck";
import { usePlan, type RebuildChange } from "./usePlan";
import { WeekStrip } from "./WeekStrip";

const STALE_DAYS = 7;
const WEEK = 7;
const PULSE_MS = 300;
const DESKTOP = "(min-width: 1024px)";

type Notice = Pick<Plan, "timeShort" | "mockShortfall">;

/** Final sizes, so nothing moves when the plan arrives. */
const Skeleton = () => (
  <div className="pp-skeleton" aria-busy="true" aria-label="Loading your plan">
    <div className="pp-skel-summary">
      <span className="pp-skel-bar" style={{ width: "40%" }} />
      <span className="pp-skel-bar pp-skel-bar-lg" style={{ width: "80%" }} />
      <span className="pp-skel-bar pp-skel-bar-lg" style={{ width: "55%" }} />
      <span className="pp-skel-tiles">
        <span />
        <span />
        <span />
      </span>
    </div>
    <div className="pp-skel-days">
      {Array.from({ length: WEEK }, (_, i) => (
        <span key={i} />
      ))}
    </div>
  </div>
);

export function PlanPreview({ exam }: { exam: { slug: string; shortName: string; guideHref: string } }) {
  const { plan, isFailed, retry, rebuild } = usePlan(exam.slug);
  const inputRef = useRef<HTMLInputElement>(null);
  const titleFocused = useRef(false);
  const [isPulsing, setPulsing] = useState(false);
  const [isSwapping, setSwapping] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  // The last notice shown stays rendered so the box can collapse closed once a rebuild resolves it.
  const [notice, setNotice] = useState<Notice | null>(null);
  const [seenPlan, setSeenPlan] = useState<Plan | null>(null);
  const hasNotice = Boolean(plan?.timeShort || plan?.mockShortfall);
  if (plan !== seenPlan) {
    setSeenPlan(plan);
    if (plan && hasNotice) setNotice({ timeShort: plan.timeShort, mockShortfall: plan.mockShortfall });
  }

  useEffect(() => {
    if (!plan || titleFocused.current) return;
    titleFocused.current = true;
    document.getElementById("pp-title")?.focus({ preventScroll: true });
  }, [plan]);

  const setupHref = `/exams/${exam.slug}/plan`;

  const onRebuild = async (change: RebuildChange) => {
    setSwapping(true);
    setAnnouncement("");
    const isDone = await rebuild(change);
    setSwapping(false);
    setAnnouncement(isDone ? "Plan updated." : "We couldn’t update the plan. Try again.");
    return isDone;
  };

  const keepFree = () => {
    const input = inputRef.current;
    const target = input ?? document.getElementById("pp-offer-title");
    const isPhone = !window.matchMedia(DESKTOP).matches;
    if (isPhone) {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      target?.closest(".pp-offer")?.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
    }
    target?.focus({ preventScroll: isPhone });
    setPulsing(true);
    setTimeout(() => setPulsing(false), PULSE_MS);
  };

  if (isFailed) {
    return (
      <div className="pp-failed" role="alert">
        <p>We couldn’t load your plan. Check your connection and try again.</p>
        <button type="button" className="pp-pill pp-pill-outline" onClick={retry}>
          Try again
        </button>
      </div>
    );
  }
  if (!plan) return <Skeleton />;

  const today = todayIn(Intl.DateTimeFormat().resolvedOptions().timeZone);
  const isLastWeek = plan.daysToGo <= WEEK;
  const days = (isLastWeek ? plan.days : plan.days.slice(0, WEEK)).map((day) => ({ ...day, isToday: day.date === today }));

  return (
    <>
      <div className="pp-layout" data-swapping={isSwapping || undefined}>
        {daysBetween(plan.builtOn, today) > STALE_DAYS && <StaleBanner builtOn={plan.builtOn} onRebuild={onRebuild} />}
        <SummaryCard plan={plan} examName={exam.shortName} setupHref={setupHref} />
        {notice && <TimeCheck notice={notice} isOpen={hasNotice} setupHref={setupHref} onRebuild={onRebuild} />}
        <WeekStrip days={days} isLastWeek={isLastWeek} examName={exam.shortName} onKeepFree={keepFree} />
        <div className="pp-offer-col">
          <AccountOffer planId={plan.id} inputRef={inputRef} isPulsing={isPulsing} />
        </div>
        <RestSummary weeks={plan.weekSummaries} />
        <nav className="pp-links" aria-label="More about your plan">
          <Link href={setupHref} prefetch={false}>
            Change my answers
          </Link>
          <span aria-hidden="true">·</span>
          <Link href={exam.guideHref} prefetch={false}>
            Read the study guide
          </Link>
          <span aria-hidden="true">·</span>
          <Link href="/method#plan" prefetch={false}>
            How the plan is built <span aria-hidden="true">→</span>
          </Link>
        </nav>
      </div>
      <p role="status" className="sr-only">
        {announcement}
      </p>
    </>
  );
}
