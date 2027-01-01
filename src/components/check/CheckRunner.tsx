"use client";

import "@/components/question/question.css";
import "./check.css";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useReducer, useRef, useState } from "react";
import { QuestionCard } from "@/components/question/QuestionCard";
import { sendWhenConnected } from "@/components/offline/connection";
import { OfflineBar } from "@/components/offline/OfflineBar";
import { sameChoice } from "@/components/question/logic";
import { ReportHost } from "@/components/report/ReportHost";
import { finishCheck, getQuestion, getSession, postAnswer, startCheck } from "./api";
import { CheckProgress, CheckSkeleton, CheckTopBar, RetakeCard } from "./CheckChrome";
import {
  answerAt,
  answeredCount,
  CHECK_LENGTH,
  clampView,
  INITIAL_RUNNER,
  isReadOnly,
  pauseWatch,
  readWatch,
  resumeWatch,
  runnerReducer,
  startWatch,
  summaryOf,
} from "./machine";
import { isStartedOver, isStorageBlocked, readGuest, readMirror, readPending, writeGuest, writeMirror, writeSummary } from "./storage";
import type { CheckAnswer, CheckSession, PendingAnswer } from "./types";
import { useTabClaim } from "./useTabClaim";

const SWAP_OUT_MS = 150;
/** The explanation panel opens in 200 ms; a smooth scroll started while it grows gets cancelled. */
const PANEL_OPEN_MS = 220;
const PHONE = "(max-width: 767.98px)";
const TEXT_ENTRY = "input, textarea, select, [contenteditable]:not([contenteditable='false']), [role='dialog']";

type Props = { exam: { slug: string; name: string } };

const urlFor = (index: number) => `${location.pathname}?q=${index + 1}`;
/** Height of the check's own top bar (check.css). */
const TOP_BAR = 56;
const prefersReducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Scores one answer on the server. If it already had one (an earlier try got through), that one comes back and counts. */
async function send(sessionId: string, pending: PendingAnswer): Promise<CheckAnswer> {
  const { selected, ...result } = await postAnswer(sessionId, pending);
  return { selected, dontKnow: result.dontKnow, correct: result.correct, result, timeMs: pending.timeMs, at: new Date().toISOString() };
}

/** An answer checked last time that never came back (closed, crashed, offline): sent now. If it can't be, the card shows it with "Try again". */
async function withPending(local: CheckSession): Promise<CheckSession> {
  const pending = readPending(local);
  const answer = pending && (await send(local.id, pending).catch(() => null));
  return answer ? { ...local, answers: { ...local.answers, [pending.questionId]: answer } } : local;
}

/** The server may hold answers this device lost (a failed write): keep whichever copy knows more. */
async function withServerCopy(local: CheckSession): Promise<CheckSession> {
  const remote = await getSession(local.id).catch(() => null);
  if (!remote || answeredCount(remote) <= answeredCount(local)) return local;
  return { ...remote, current: Math.max(local.current, remote.current) };
}

/** Which session this visit continues: a retake, a fresh start after "Start over", this device's copy, or the server's. */
async function openSession(exam: string, isRetake: boolean): Promise<CheckSession> {
  const guest = readGuest();
  if (isRetake) return startCheck(exam, "retake", guest);
  const local = readMirror(exam);
  if (local) return withServerCopy(await withPending(local));
  // Said again here: the exam page's own message to the server may still be on its way, and "resume" would bring the old check back.
  return startCheck(exam, isStartedOver(exam) ? "restart" : "resume", guest);
}

export function CheckRunner({ exam }: Props) {
  const router = useRouter();
  const [state, dispatch] = useReducer(runnerReducer, INITIAL_RUNNER);
  const [boot, setBoot] = useState(0);
  const [isBlocked, setIsBlocked] = useState(false);
  const [finishError, setFinishError] = useState(false);
  /** The question whose stored answer isn't the one on the card: the card starts again from the stored one. */
  const [corrected, setCorrected] = useState<string | null>(null);
  const { isOwner, takeOver } = useTabClaim(exam.slug);
  const watch = useRef(startWatch(0));
  const loading = useRef(new Set<number>());
  const shouldPush = useRef(false);
  const justChecked = useRef(false);
  const stage = useRef<HTMLDivElement>(null);
  /**
   * One open per boot: a second concurrent start would make a second guest, and the cookie could end up on the wrong
   * one. Shared only while in flight (React's dev double-run); a page shown again later (Next keeps it in <Activity>)
   * opens afresh, since a retake or another tab may have changed everything.
   */
  const opening = useRef<{ boot: number; promise: Promise<CheckSession>; isSettled: boolean } | null>(null);
  /** The copy last written. Effects re-run when Next shows this page again; that must not write an old copy back. */
  const saved = useRef<CheckSession | null>(null);
  const examHref = `/exams/${exam.slug}`;
  const { session, view, phase } = state;
  const question = state.questions[view];
  const isLast = view === CHECK_LENGTH - 1;

  // ---------- Open the session (again after "Use this tab instead", so this tab picks up the other's answers).
  useEffect(() => {
    let isCancelled = false;
    const params = new URLSearchParams(location.search);
    const isRetake = params.get("retake") === "1";
    if (opening.current?.boot !== boot) {
      const entry = { boot, promise: openSession(exam.slug, isRetake), isSettled: false };
      entry.promise.finally(() => (entry.isSettled = true)).catch(() => {});
      opening.current = entry;
    }
    opening.current.promise.then(
      (opened) => {
        if (isCancelled) return;
        setIsBlocked(isStorageBlocked());
        writeGuest(opened.guestId);
        if (opened.status === "finished" && !isRetake) {
          router.replace(`${examHref}/check/result?session=${encodeURIComponent(opened.id)}`);
          return;
        }
        const index = clampView(opened, Number(params.get("q")) - 1);
        if (!isRetake) history.replaceState(history.state, "", urlFor(index));
        dispatch({ type: "ready", session: opened, view: index, showStart: isRetake });
      },
      () => !isCancelled && dispatch({ type: "loadFailed" }),
    );
    return () => {
      isCancelled = true;
      if (opening.current?.isSettled) opening.current = null;
    };
  }, [boot, exam.slug, examHref, router]);

  // ---------- Save this device's copy whenever the session moves (never from a tab that lost the claim).
  useEffect(() => {
    if (!session || phase === "start" || !isOwner || saved.current === session) return;
    saved.current = session;
    writeMirror(session);
    writeSummary(exam.slug, summaryOf(session));
  }, [session, phase, isOwner, exam.slug]);

  // ---------- Questions: the one on screen, and the next one as soon as this one is checked.
  const load = useEffectEvent(async (index: number) => {
    if (!session || state.questions[index] || loading.current.has(index)) return;
    loading.current.add(index);
    try {
      dispatch({ type: "loaded", index, question: await getQuestion(session.id, index) });
    } catch {
      if (index === state.view) dispatch({ type: "loadFailed" });
    } finally {
      loading.current.delete(index);
    }
  });
  useEffect(() => {
    if (phase === "loading" && session) void load(view);
    if (phase === "checked" && view + 1 < CHECK_LENGTH) void load(view + 1);
  }, [phase, view, session]);

  // ---------- Time on question: restarts with each unanswered question, pauses while the tab is hidden.
  useEffect(() => {
    if (phase === "answering") watch.current = startWatch(performance.now());
  }, [phase, view]);
  useEffect(() => {
    const onVisibility = () => {
      const now = performance.now();
      watch.current = document.hidden ? pauseWatch(watch.current, now) : resumeWatch(watch.current, now);
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  async function check(selected: string[], dontKnow: boolean) {
    if (!session) throw new Error("No check open");
    const questionId = session.order[view];
    const pending: PendingAnswer = { questionId, selected, dontKnow, timeMs: Math.round(readWatch(watch.current, performance.now())) };
    dispatch({ type: "check" });
    writeMirror(session, pending);
    try {
      const answer = await sendWhenConnected(
        () => send(session.id, pending),
        (isOffline) => dispatch({ type: "waiting", isOffline }),
      );
      justChecked.current = true;
      if (!sameChoice(answer.selected, selected)) setCorrected(questionId);
      dispatch({ type: "checked", questionId, answer });
      return answer.result;
    } catch (error) {
      dispatch({ type: "checkFailed" });
      throw error;
    }
  }

  /** A new choice after a failed check: the old one must never be sent later. */
  function dropOldPending(selected: string[]) {
    const kept = session && readPending(session);
    if (kept?.questionId === question?.id && kept && !sameChoice(kept.selected, selected)) writeMirror(session, null);
  }

  // ---------- Moving between questions: Next pushes ?q=, the browser's back and forward replay it.
  async function finish() {
    if (!session) return;
    dispatch({ type: "finish" });
    setFinishError(false);
    try {
      const done = await finishCheck(session.id);
      const finished: CheckSession = { ...session, status: "finished", topSection: done.topSection };
      writeMirror(finished);
      writeSummary(exam.slug, summaryOf(finished, done.score, done.topSection));
      router.push(done.resultUrl);
    } catch {
      dispatch({ type: "finishFailed" });
      setFinishError(true);
    }
  }

  function next() {
    if (phase !== "checked" || !isOwner) return;
    if (isLast) return void finish();
    shouldPush.current = true;
    dispatch({ type: "go", to: view + 1 });
  }

  const onPopState = useEffectEvent(() => {
    if (!session || phase === "start") return;
    const requested = Number(new URLSearchParams(location.search).get("q")) - 1;
    const index = clampView(session, requested);
    if (index !== requested) history.replaceState(history.state, "", urlFor(index));
    shouldPush.current = false;
    dispatch({ type: "go", to: index });
  });
  useEffect(() => {
    const listener = () => onPopState();
    window.addEventListener("popstate", listener);
    return () => window.removeEventListener("popstate", listener);
  }, []);

  useEffect(() => {
    if (phase !== "advancing") return;
    if (shouldPush.current) history.pushState(history.state, "", urlFor(state.target));
    shouldPush.current = false;
    const timer = setTimeout(() => dispatch({ type: "arrive" }), prefersReducedMotion() ? 0 : SWAP_OUT_MS);
    return () => clearTimeout(timer);
  }, [phase, state.target]);

  // ---------- After a move: focus the question, announce it once, retitle the tab.
  const isCardShown = Boolean(question) && phase !== "advancing" && phase !== "loading" && phase !== "start";
  useEffect(() => {
    document.title =
      phase === "start" ? "Retake the check · Readyline" : `Question ${view + 1} of ${CHECK_LENGTH} · Check · Readyline`;
  }, [phase, view]);
  useEffect(() => {
    if (!isCardShown || !state.hasMoved) return;
    stage.current?.querySelector<HTMLElement>(".qc-text")?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [isCardShown, view, state.hasMoved]);
  // Changes once per move, so the live region says it once.
  const announcement = isCardShown && state.hasMoved ? `Question ${view + 1} of ${CHECK_LENGTH}` : "";

  // ---------- Phones: after checking, bring the verdict to the top (the card already focused it).
  useEffect(() => {
    if (phase !== "checked" || !justChecked.current) return;
    justChecked.current = false;
    if (!matchMedia(PHONE).matches) return;
    // After the card has focused its verdict (a tick later) and the panel has opened: either would cancel the scroll.
    const isInstant = prefersReducedMotion();
    const timer = setTimeout(
      () => stage.current?.querySelector(".qc-verdict")?.scrollIntoView({ block: "start", behavior: isInstant ? "instant" : "smooth" }),
      isInstant ? 0 : PANEL_OPEN_MS,
    );
    return () => clearTimeout(timer);
  }, [phase]);

  // ---------- N goes on after checking (Enter is the card's). Esc does nothing here on purpose.
  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== "n" && event.key !== "N") return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.target instanceof HTMLElement && event.target.closest(TEXT_ENTRY)) return;
    if (phase !== "checked") return;
    event.preventDefault();
    next();
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKey(event);
    document.addEventListener("keydown", listener);
    return () => document.removeEventListener("keydown", listener);
  }, []);

  function begin() {
    history.replaceState(history.state, "", urlFor(0));
    dispatch({ type: "begin" });
  }

  function useThisTab() {
    takeOver();
    setBoot((count) => count + 1);
  }

  const answer = session && answerAt(session, view);
  const readOnly = Boolean(session && answer && isReadOnly(session, view));
  const nextLabel = isLast ? "See my result →" : "Next question →";
  const hasPhoneNext = isOwner && (phase === "checked" || phase === "finishing");

  function stageContent() {
    if (!isOwner) {
      return (
        <div className="qc-card check-panel check-notice" role="alert" tabIndex={-1} ref={(node) => node?.focus()}>
          <p className="check-panel-title">This check is open in another tab.</p>
          <div className="check-panel-actions">
            <button type="button" className="qc-primary" onClick={useThisTab}>
              Use this tab instead
            </button>
          </div>
        </div>
      );
    }
    if (phase === "start" && session) return <RetakeCard session={session} examHref={examHref} onStart={begin} />;
    if (phase === "loadError") {
      return (
        <div className="qc-card check-panel check-fade" role="alert">
          <p className="check-panel-title">We couldn&apos;t load the next question.</p>
          <div className="check-panel-actions">
            <button type="button" className="check-outline" onClick={() => (session ? dispatch({ type: "retry" }) : setBoot((n) => n + 1))}>
              Try again
            </button>
          </div>
        </div>
      );
    }
    const shown = question;
    if (!shown || !session) return <CheckSkeleton />;
    const pending = answer ? null : readPending(session);
    const kept = pending?.questionId === shown.id ? pending : null;
    return (
      <div
        key={corrected === shown.id ? `${shown.id}-stored` : shown.id}
        className="check-card"
        data-dir={state.direction}
        data-animate={state.hasMoved || undefined}
        data-leaving={phase === "advancing" || undefined}
      >
        {readOnly && <p className="check-readonly-note">You&apos;ve answered this one. Answers can&apos;t be changed.</p>}
        <QuestionCard
          question={shown}
          context="check"
          isLast={isLast}
          readOnly={readOnly}
          pendingOffline={state.isOffline}
          initial={
            answer
              ? { phase: "done", selected: answer.selected, dontKnow: answer.dontKnow, result: answer.result }
              : kept
                ? { phase: "failed", selected: kept.selected, dontKnow: kept.dontKnow }
                : undefined
          }
          onChange={dropOldPending}
          onCheck={check}
          onNext={next}
        />
      </div>
    );
  }

  return (
    <div className="check-page" data-phone-next={hasPhoneNext || undefined}>
      <CheckTopBar examName={exam.name} examHref={examHref} position={session && phase !== "start" ? view + 1 : null} />
      <OfflineBar top={TOP_BAR} />
      <main className="check-main">
        <h1 className="sr-only">{exam.name}: 10-question check</h1>
        <CheckProgress session={phase === "start" ? null : session} view={phase === "start" ? 0 : view} isStorageBlocked={isBlocked} />
        <div ref={stage} className="check-stage">
          {stageContent()}
        </div>
        {finishError && (
          <p className="check-error" role="alert">
            Couldn&apos;t open your result. Your answers are saved.{" "}
            <button type="button" className="qc-retry" onClick={() => void finish()}>
              Try again
            </button>
          </p>
        )}
      </main>
      {hasPhoneNext && (
        <div className="check-phone-next">
          <button type="button" className="qc-primary" onClick={next} aria-busy={phase === "finishing" || undefined}>
            {nextLabel}
          </button>
        </div>
      )}
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
      <ReportHost />
    </div>
  );
}
