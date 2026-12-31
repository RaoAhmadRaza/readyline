"use client";

import "@/components/question/question.css";
import "@/components/check/check.css";
import "./practice.css";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { CheckSkeleton } from "@/components/check/CheckChrome";
import { OfflineBar } from "@/components/offline/OfflineBar";
import { nextLabel, reviewLabel } from "@/components/question/logic";
import { QuestionCard } from "@/components/question/QuestionCard";
import { ReportHost } from "@/components/report/ReportHost";
import { PracticeBar } from "./PracticeBar";
import { StopDialog } from "./StopDialog";
import { usePractice } from "./usePractice";

/** The top bar and the progress line (practice.css). */
const TOP = 60;
/** The explanation opens in 200 ms; a smooth scroll started while it grows gets cancelled. */
const PANEL_OPEN_MS = 220;
const PHONE = "(max-width: 767.98px)";
const prefersReducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

type Props = { exam: string; set: string };

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="qc-card check-panel check-fade" role="alert">
      <p className="check-panel-title">{title}</p>
      <div className="check-panel-actions">{children}</div>
    </div>
  );
}

export function PracticeRunner({ exam, set }: Props) {
  const router = useRouter();
  const practice = usePractice(exam, set);
  const { phase, session, found, isOwner } = practice;
  /** Which way the last move went. null: nothing has moved, so nothing animates and focus stays where it is. */
  const [direction, setDirection] = useState<1 | -1 | null>(null);
  const [isStopOpen, setIsStopOpen] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const hasJustChecked = useRef(false);

  const practiceHref = `/exams/${exam}/practice`;
  const isReady = phase === "ready" && session !== null;
  const n = session?.current ?? 0;
  const total = session?.total ?? 0;
  const isExamStyle = session?.style === "exam";
  const isLast = isReady && n === total;
  const isCardShown = isReady && isOwner && found !== undefined;
  const isChecked = isReady && session.checked !== null;

  function go(to: number) {
    if (!isCardShown || to < 1) return;
    if (to > total) return void practice.finish();
    setDirection(to > n ? 1 : -1);
    practice.go(to);
  }

  function next() {
    if (isExamStyle || isChecked) go(n + 1);
  }

  async function check(selected: string[], dontKnow: boolean) {
    const result = await practice.check(selected, dontKnow);
    hasJustChecked.current = true;
    return result;
  }

  function stop() {
    setIsStopOpen(false);
    router.push(practiceHref);
  }

  // ---------- After a move: the top of the page, focus on the question, and the tab's title.
  useEffect(() => {
    if (total > 0) document.title = `Question ${n} of ${total} · Practice · Readyline`;
  }, [n, total]);
  useEffect(() => {
    if (!isCardShown || direction === null) return;
    stage.current?.querySelector<HTMLElement>(".qc-text")?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [isCardShown, n, direction]);

  // ---------- Phones: after checking, bring the verdict to the top (the card already focused it).
  useEffect(() => {
    if (!isChecked || !hasJustChecked.current) return;
    hasJustChecked.current = false;
    if (!matchMedia(PHONE).matches) return;
    const isInstant = prefersReducedMotion();
    const timer = setTimeout(
      () => stage.current?.querySelector(".qc-verdict")?.scrollIntoView({ block: "start", behavior: isInstant ? "instant" : "smooth" }),
      isInstant ? 0 : PANEL_OPEN_MS,
    );
    return () => clearTimeout(timer);
  }, [isChecked]);

  const review = found?.reviewDays === undefined ? "" : ` ${reviewLabel(found.reviewDays)}.`;
  // Changes once per move, so the live region says it once.
  const announcement = isCardShown && direction !== null ? `Question ${n} of ${total}.${review}` : "";
  const examNext = isLast ? "Finish set" : "Next";
  const previous = (
    <button type="button" className="qc-secondary" aria-disabled={n === 1 || undefined} onClick={() => go(n - 1)}>
      Previous
    </button>
  );
  const isFinishing = practice.finishing === "yes" || undefined;

  function stageContent() {
    if (!isOwner) {
      return (
        <div className="qc-card check-panel check-notice" role="alert" tabIndex={-1} ref={(node) => node?.focus()}>
          <p className="check-panel-title">This set is open in another tab.</p>
          <div className="check-panel-actions">
            <button type="button" className="qc-primary" onClick={practice.takeOver}>
              Use this tab instead
            </button>
          </div>
        </div>
      );
    }
    if (phase === "missing") {
      return (
        <Panel title="We can't find this practice set.">
          <Link href={practiceHref} className="check-outline">
            Back to practice
          </Link>
        </Panel>
      );
    }
    if (phase === "failed" || (isReady && !found && practice.hasFailed)) {
      return (
        <Panel title="We couldn't load the question.">
          <button type="button" className="check-outline" onClick={phase === "failed" ? practice.retry : practice.reload}>
            Try again
          </button>
        </Panel>
      );
    }
    if (!isReady || !found) return <CheckSkeleton />;
    const { question, reviewDays } = found;
    const { checked } = session;
    const { kept } = practice;
    return (
      <div key={`${n}-${practice.opened}`} className="practice-card" data-dir={direction ?? undefined}>
        <QuestionCard
          question={question}
          context="practice"
          hideSection={!session.isMixed}
          reviewDays={reviewDays}
          isLast={isLast}
          isFlagged={session.flagged.includes(n)}
          onFlagChange={practice.flag}
          isSaved={session.saved.includes(question.id)}
          onSaveChange={(isSaved) => practice.save(question.id, isSaved)}
          pendingOffline={practice.isWaiting}
          feedbackAtEnd={isExamStyle}
          initial={
            isExamStyle
              ? { selected: session.answers[n] ?? [] }
              : checked
                ? { phase: "done", ...checked }
                : kept
                  ? { phase: "failed", selected: kept.selected, dontKnow: kept.dontKnow }
                  : undefined
          }
          onChange={isExamStyle ? practice.choose : practice.dropKept}
          onCheck={check}
          onNext={next}
          footer={
            isExamStyle && (
              <>
                {previous}
                <button type="button" className="qc-primary" onClick={next} aria-busy={isFinishing}>
                  {examNext}
                </button>
              </>
            )
          }
        />
      </div>
    );
  }

  const hasPhoneBar = isCardShown && (isExamStyle || isChecked);
  return (
    <div className="practice-page" data-phone-bar={hasPhoneBar || undefined}>
      <PracticeBar
        place={session && { name: session.name, current: n, total }}
        style={session?.style ?? "practice"}
        onStop={() => setIsStopOpen(true)}
      />
      <OfflineBar top={TOP} />
      <main className="practice-main">
        <h1 className="sr-only">Practice{session ? `: ${session.name}` : ""}</h1>
        <div ref={stage} className="practice-stage">
          {stageContent()}
        </div>
        <p role="status" className="practice-note">
          {practice.isInTrouble && "Not saved yet. Your answers are safe. Trying again."}
        </p>
        {practice.finishing === "failed" && (
          <p className="practice-note" role="alert">
            Couldn&apos;t finish the set. Your answers are saved.{" "}
            <button type="button" className="qc-retry" onClick={() => void practice.finish()}>
              Try again
            </button>
          </p>
        )}
      </main>
      {hasPhoneBar && (
        <div className="practice-phone-bar">
          {isExamStyle && previous}
          <button type="button" className="qc-primary" onClick={next} aria-busy={isFinishing}>
            {isExamStyle ? examNext : nextLabel("practice", isLast)}
          </button>
        </div>
      )}
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
      <StopDialog isOpen={isStopOpen} onKeepGoing={() => setIsStopOpen(false)} onStop={stop} />
      <ReportHost />
    </div>
  );
}
