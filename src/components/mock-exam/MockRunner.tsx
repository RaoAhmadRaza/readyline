"use client";

import "@/components/question/question.css";
import "./mock-exam.css";
import { notFound } from "next/navigation";
import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { getSnapshot, ONLINE, subscribe } from "@/components/offline/connection";
import { ReportHost } from "@/components/report/ReportHost";
import { FinishDialog } from "./FinishDialog";
import { GridSheet } from "./GridSheet";
import { ChevronUpIcon } from "./icons";
import { answeredSet, blankOnes, type NoticeMinutes } from "./logic";
import { MockBar, RunningBar } from "./MockBar";
import { MockGrid } from "./MockGrid";
import { MockNotice } from "./MockNotice";
import { MockQuestion } from "./MockQuestion";
import { MockStrip } from "./MockStrip";
import { TimeUp } from "./TimeUp";
import { useMockExam } from "./useMockExam";
import { useMockQuestions } from "./useMockQuestions";

const DESKTOP = "(min-width: 1024px)";
const TEXT_ENTRY = "input:not([type='radio'], [type='checkbox']), textarea, select, [contenteditable]:not([contenteditable='false'])";
/** Any dialog, wherever the focus is: ours, or the report. Not one on a page the learner left: Next keeps those in memory, hidden. */
const isDialogShown = (state = "") =>
  [...document.querySelectorAll(`[role='dialog']${state}`)].some((dialog) => dialog.getClientRects().length > 0);
/**
 * The focus reaches a dialog a moment after it opens. Until then the card still has it, and a key would change the answer
 * behind the dialog. Escape and Tab belong to the dialog.
 */
function keepFromCard(event: KeyboardEvent) {
  if (event.key === "Escape" || event.key === "Tab" || !isDialogShown("[data-open]")) return;
  if (event.target instanceof Element && event.target.closest("[role='dialog']")) return;
  event.preventDefault();
  event.stopPropagation();
}
const questionText = () => document.querySelector<HTMLElement>(".mock-exam-stage .qc-text");
const NO_NEEDS: number[] = [];

type Props = { exam: { slug: string; name: string }; attempt: string };

export function MockRunner({ exam, attempt }: Props) {
  const mock = useMockExam(exam.slug, attempt);
  const { phase, info, isOwner, copy, clock } = mock;
  const { current, answers } = copy;
  const needs = info?.needs ?? NO_NEEDS;
  const total = needs.length;
  const { questions, hasFailed, retry } = useMockQuestions(mock.api, total, current);
  const isOffline = useSyncExternalStore(subscribe, getSnapshot, () => ONLINE).status === "offline";

  const [openDialog, setOpenDialog] = useState<"finish" | "grid" | null>(null);
  const [sending, setSending] = useState<"idle" | "sending" | "retrying">("idle");
  const submitting = useRef<AbortController | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const shouldFocus = useRef(false);

  const answered = useMemo(() => answeredSet(needs, answers), [needs, answers]);
  const flagged = useMemo(() => new Set(copy.flagged), [copy.flagged]);
  const question = questions.get(current);
  const isWorking = phase === "working" && isOwner && info !== null;

  // ---------- Moving. Every way of changing question comes through here.
  function go(n: number) {
    setOpenDialog(null);
    if (n < 1 || n > total || !isWorking) return;
    shouldFocus.current = true;
    if (n === current) return focusQuestion();
    mock.moveTo(n);
    setAnnouncement(`Question ${n} of ${total}`);
  }
  function focusQuestion() {
    const text = questionText();
    if (!text) return;
    shouldFocus.current = false;
    text.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }
  const focusMoved = useEffectEvent(() => shouldFocus.current && focusQuestion());
  const isQuestionShown = question !== undefined;
  useEffect(() => {
    if (isQuestionShown) focusMoved();
  }, [current, isQuestionShown]);

  const actions = useRef({ go, answer: mock.answer, flag: mock.flag });
  useEffect(() => {
    actions.current = { go, answer: mock.answer, flag: mock.flag };
  });
  // Stable, so a tick or a save doesn't redraw the card and the grid.
  const onGo = useCallback((n: number) => actions.current.go(n), []);
  const onAnswer = useCallback((n: number, selected: string[]) => actions.current.answer(n, selected), []);
  const onFlag = useCallback((n: number, isFlagged: boolean) => {
    actions.current.flag(n, isFlagged);
    setAnnouncement(`Question ${n} ${isFlagged ? "flagged" : "not flagged"}`);
  }, []);

  // ---------- Keys. 1-6, F and X belong to the card. Nothing here can submit.
  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (!isWorking || event.metaKey || event.ctrlKey || event.altKey) return;
    const target = event.target instanceof HTMLElement ? event.target : document.body;
    if (isDialogShown() || target.closest(TEXT_ENTRY)) return;
    const isInGrid = target.closest(".mock-exam-grid") !== null;
    if (event.key === "Escape" && isInGrid) return questionText()?.focus();
    // The card marks the arrows with preventDefault, so `defaultPrevented` says nothing about whether to act.
    if ((event.key === "ArrowLeft" || event.key === "ArrowRight") && !isInGrid) {
      event.preventDefault();
      if (!event.repeat) go(current + (event.key === "ArrowRight" ? 1 : -1));
    }
    if ((event.key === "g" || event.key === "G") && !event.repeat) {
      event.preventDefault();
      if (!matchMedia(DESKTOP).matches) return setOpenDialog("grid");
      document.querySelector<HTMLElement>(".mock-exam-aside [aria-current]")?.focus();
    }
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKey(event);
    document.addEventListener("keydown", listener);
    // On the way down, before the card and its options hear the key.
    window.addEventListener("keydown", keepFromCard, true);
    return () => {
      document.removeEventListener("keydown", listener);
      window.removeEventListener("keydown", keepFromCard, true);
    };
  }, []);

  // ---------- Finishing
  async function submit() {
    const controller = new AbortController();
    submitting.current = controller;
    setSending("sending");
    const resultUrl = await mock.finish("submit", controller.signal, () => setSending("retrying"));
    // Even after "Keep working": if the server already had it, the mock is finished.
    if (resultUrl) mock.leaveFor(resultUrl);
  }
  function stopSubmitting() {
    if (!submitting.current) return;
    submitting.current.abort();
    submitting.current = null;
    setSending("idle");
  }
  function closeReview() {
    if (submitting.current) mock.keepWorking();
    stopSubmitting();
    setOpenDialog(null);
  }
  useEffect(() => () => submitting.current?.abort(), []);

  function onTimeUp() {
    stopSubmitting();
    setOpenDialog(null);
    mock.lock();
  }
  function onNotice(minutes: NoticeMinutes) {
    if (copy.announced.includes(minutes)) return;
    mock.markAnnounced(minutes);
    setAnnouncement(`${minutes} minutes left.`);
  }

  const { number } = info ?? { number: null };
  useEffect(() => {
    if (number !== null) document.title = `Question ${current} of ${total} · Mock ${number} · Readyline`;
  }, [number, current, total]);

  if (phase === "missing") notFound();

  const page = (bar: ReactNode, children: ReactNode) => (
    <div className="mock-exam-page">
      {bar}
      {children}
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
    </div>
  );

  if (phase === "failed") {
    return page(
      <MockBar number={null} secondsLeft={null} />,
      <main className="mock-exam-center">
        <div className="mock-exam-card mock-exam-message" role="alert">
          <h2 className="mock-exam-message-title">We couldn&apos;t open your mock.</h2>
          <button type="button" className="mock-exam-pill mock-exam-outline" onClick={mock.retry}>
            Try again
          </button>
        </div>
      </main>,
    );
  }
  if (phase === "loading" || !info) {
    return page(
      info ? <RunningBar number={info.number} clock={clock} /> : <MockBar number={null} secondsLeft={null} />,
      <main className="mock-exam-main" aria-busy="true">
        <span className="sr-only">Opening your mock</span>
        <div className="mock-exam-columns">
          <CardSkeleton />
          <div className="mock-exam-card mock-exam-aside mock-exam-aside-empty" />
        </div>
      </main>,
    );
  }
  if (!isOwner) {
    return page(
      <RunningBar number={info.number} clock={clock} />,
      <main className="mock-exam-center">
        <MockNotice title="This mock is open in another tab." look="tab">
          <button type="button" className="mock-exam-pill mock-exam-mint" onClick={mock.takeOver}>
            Use it here
          </button>
        </MockNotice>
      </main>,
    );
  }
  if (phase === "timeUp") {
    return page(
      <MockBar number={info.number} secondsLeft={0} />,
      <main className="mock-exam-center">
        <TimeUp finish={mock.finish} onDone={mock.leaveFor} />
      </main>,
    );
  }

  const gridProps = { total, current, answered, flagged, onGo };
  return page(
    <>
      <RunningBar
        number={info.number}
        clock={clock}
        isClockHidden={copy.isClockHidden}
        onToggleClock={mock.toggleClock}
        onFinish={() => setOpenDialog("finish")}
        onNotice={onNotice}
        onTimeUp={onTimeUp}
      />
      <MockStrip hasUnsent={copy.unsent.length > 0} isInTrouble={mock.isInTrouble} />
    </>,
    <>
      <main className="mock-exam-main">
        <div className="mock-exam-columns">
          <div className="mock-exam-stage">
            {question ? (
              <MockQuestion
                key={`${question.id}-${mock.opened}`}
                n={current}
                total={total}
                question={question}
                selected={answers[current] ?? []}
                isFlagged={flagged.has(current)}
                onAnswer={onAnswer}
                onFlag={onFlag}
                onGo={onGo}
              />
            ) : isOffline ? (
              <div className="mock-exam-card mock-exam-message" role="status">
                <p>This question will open when you&apos;re back online.</p>
              </div>
            ) : hasFailed ? (
              <div className="mock-exam-card mock-exam-message" role="alert">
                <p>We couldn&apos;t load this question.</p>
                <button type="button" className="mock-exam-pill mock-exam-outline" onClick={retry}>
                  Try again
                </button>
              </div>
            ) : (
              <CardSkeleton />
            )}
          </div>
          <div className="mock-exam-card mock-exam-aside">
            <MockGrid {...gridProps} />
          </div>
        </div>
        <p className="mock-exam-independent">Independent. Not affiliated with Salesforce.</p>
      </main>
      <PhoneBar current={current} total={total} onGo={onGo} onOpenGrid={() => setOpenDialog("grid")} />
      <GridSheet {...gridProps} isOpen={openDialog === "grid"} onClose={() => setOpenDialog(null)} focusAfter={questionText} />
      <FinishDialog
        isOpen={openDialog === "finish"}
        total={total}
        blank={blankOnes(total, answered)}
        flagged={copy.flagged}
        sending={sending}
        onGo={(n) => {
          closeReview();
          onGo(n);
        }}
        onSubmit={() => void submit()}
        onClose={closeReview}
        focusAfter={questionText}
      />
      <ReportHost />
    </>,
  );
}

function CardSkeleton() {
  return (
    <div className="mock-exam-card mock-exam-skeleton" aria-hidden="true">
      <span />
      <span />
      <span />
      <span />
      <span />
      <span />
    </div>
  );
}

type PhoneBarProps = { current: number; total: number; onGo: (n: number) => void; onOpenGrid: () => void };

/** Below 1024 px. On desktop these buttons sit in the card's footer. */
function PhoneBar({ current, total, onGo, onOpenGrid }: PhoneBarProps) {
  const isFirst = current === 1;
  const isLast = current === total;
  return (
    <div className="mock-exam-phone-bar">
      <button type="button" className="mock-exam-pill mock-exam-outline" aria-disabled={isFirst || undefined} onClick={() => !isFirst && onGo(current - 1)}>
        Previous
      </button>
      <button type="button" className="mock-exam-open-grid" aria-haspopup="dialog" onClick={onOpenGrid}>
        {current} of {total}
        <ChevronUpIcon />
      </button>
      <button type="button" className="mock-exam-pill mock-exam-mint" aria-disabled={isLast || undefined} onClick={() => !isLast && onGo(current + 1)}>
        Next
      </button>
    </div>
  );
}
