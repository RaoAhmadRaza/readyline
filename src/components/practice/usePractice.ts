"use client";

import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useTabClaim } from "@/components/check/useTabClaim";
import { getSnapshot, onReconnect, sendWhenConnected } from "@/components/offline/connection";
import { sameChoice } from "@/components/question/logic";
import type { CheckResult } from "@/components/question/types";
import { finishSet, getQuestion, getSession, postAnswer, saveProgress } from "./api";
import { isEmpty, isRefused, overlay, ProgressSaver } from "./progress";
import { readCopy, removeCopy, writeCopy } from "./storage";
import type { PracticeAnswer, PracticeQuestion, PracticeSession, Progress } from "./types";

export type Phase = "loading" | "ready" | "failed" | "missing";

const isOffline = () => !navigator.onLine || getSnapshot().status === "offline";

/** What this device still had to send, sent first: the server's copy is then complete. What can't go now stays here. */
async function sendLeftovers(set: string) {
  const { check, unsent } = readCopy(set);
  if (check) {
    try {
      await postAnswer(set, check);
      writeCopy(set, { check: undefined });
    } catch (error) {
      if (isRefused(error)) writeCopy(set, { check: undefined });
    }
  }
  if (!isEmpty(unsent)) {
    try {
      await saveProgress(set, unsent);
      writeCopy(set, { unsent: {} });
    } catch (error) {
      if (isRefused(error)) writeCopy(set, { unsent: {} });
    }
  }
}

/** The set: what the server knows, what this device still has to send, and the questions as they are needed. */
export function usePractice(exam: string, set: string) {
  const router = useRouter();
  const { isOwner, takeOver } = useTabClaim(set, "practice");
  const [phase, setPhase] = useState<Phase>("loading");
  const [session, setSession] = useState<PracticeSession | null>(null);
  const [questions, setQuestions] = useState<Record<number, PracticeQuestion>>({});
  /** The question that couldn't be loaded. */
  const [failedAt, setFailedAt] = useState<number | null>(null);
  /** An answer that was being checked when the page closed, and still couldn't be sent. */
  const [kept, setKept] = useState<PracticeAnswer | null>(null);
  /** Goes up when the card must start again from the stored answer. */
  const [opened, setOpened] = useState(0);
  const [tries, setTries] = useState(0);
  /** Goes up to ask again for the questions that are missing. */
  const [loads, setLoads] = useState(0);
  const [isWaiting, setIsWaiting] = useState(false);
  const [isInTrouble, setIsInTrouble] = useState(false);
  const [finishing, setFinishing] = useState<"no" | "yes" | "failed">("no");
  const saver = useRef<ProgressSaver | null>(null);
  const loading = useRef(new Set<number>());
  const current = session?.current;

  function leaveFor(doneUrl: string) {
    saver.current?.stop();
    removeCopy(set);
    router.replace(doneUrl);
  }

  // ---------- Open: again after "Use this tab instead", after "Try again", and when Next shows the page again.
  const open = useEffectEvent(async (isCancelled: () => boolean) => {
    try {
      await sendLeftovers(set);
      const found = await getSession(set);
      if (isCancelled()) return;
      if (found.exam !== exam) return setPhase("missing");
      if (found.doneUrl) return leaveFor(found.doneUrl);
      const { unsent, check } = readCopy(set);
      const next = overlay(found, unsent);
      const mine: ProgressSaver = new ProgressSaver(
        {
          send: (changes, isLeaving) => saveProgress(set, changes, isLeaving),
          isOffline,
          onUpdate: () => {
            if (saver.current !== mine) return;
            writeCopy(set, { unsent: mine.unsent });
            setIsInTrouble(mine.isInTrouble);
          },
        },
        unsent,
      );
      saver.current = mine;
      setSession(next);
      setKept(check?.n === next.current && !next.checked ? check : null);
      setOpened((count) => count + 1);
      setFinishing("no");
      setPhase("ready");
    } catch (error) {
      if (!isCancelled()) setPhase((error as { status?: number }).status === 404 ? "missing" : "failed");
    }
  });
  useEffect(() => {
    if (!isOwner) return;
    let isCancelled = false;
    void Promise.resolve().then(() => (isCancelled ? undefined : open(() => isCancelled)));
    return () => {
      isCancelled = true;
      saver.current?.leave();
      saver.current?.stop();
      saver.current = null;
    };
  }, [isOwner, tries]);

  // ---------- Questions: the one on screen, and the next one before it is needed.
  const load = useEffectEvent(async (n: number) => {
    if (!session || n < 1 || n > session.total || questions[n] || loading.current.has(n)) return;
    loading.current.add(n);
    try {
      const found = await getQuestion(set, n);
      setQuestions((all) => ({ ...all, [n]: found }));
      setFailedAt((failed) => (failed === n ? null : failed));
    } catch {
      setFailedAt(n);
    } finally {
      loading.current.delete(n);
    }
  });
  const loadAround = useEffectEvent(() => {
    if (current === undefined) return;
    void load(current);
    void load(current + 1);
  });
  useEffect(() => {
    void Promise.resolve().then(() => loadAround());
  }, [current, loads]);

  useEffect(() => {
    const stopWaiting = onReconnect(() => {
      saver.current?.flush();
      setLoads((count) => count + 1);
    });
    const onVisibility = () => (document.hidden ? saver.current?.leave() : saver.current?.flush());
    const onPageHide = () => saver.current?.leave();
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      stopWaiting();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, []);

  // ---------- What the learner does: it shows at once and is saved in the background.
  function change(changes: Progress) {
    if (!saver.current) return;
    setSession((before) => before && overlay(before, changes));
    saver.current.add(changes);
  }

  async function check(selected: string[], dontKnow: boolean): Promise<CheckResult> {
    if (!session) throw new Error("No set open");
    const answer: PracticeAnswer = { n: session.current, selected, dontKnow };
    writeCopy(set, { check: answer });
    const { selected: stored, ...result } = await sendWhenConnected(() => postAnswer(set, answer), setIsWaiting);
    writeCopy(set, { check: undefined });
    setSession((before) => (before?.current === answer.n ? { ...before, checked: { selected: stored, dontKnow: result.dontKnow, result } } : before));
    // Another device answered first: that answer counts, so the card shows it.
    if (!sameChoice(stored, selected)) setOpened((count) => count + 1);
    return result;
  }

  /** Exam style. The card also reports its first choice when it appears. */
  function choose(selected: string[]) {
    if (!session || sameChoice(session.answers[session.current] ?? [], selected)) return;
    change({ answers: { [session.current]: selected } });
  }

  async function finish() {
    if (!saver.current || finishing === "yes") return;
    setFinishing("yes");
    try {
      await saver.current.drain();
      leaveFor((await finishSet(set)).doneUrl);
    } catch {
      setFinishing("failed");
    }
  }

  const retry = () => {
    setPhase("loading");
    setTries((count) => count + 1);
  };

  return {
    phase,
    session,
    found: current === undefined ? undefined : questions[current],
    hasFailed: failedAt !== null && failedAt === current,
    kept,
    opened,
    isOwner,
    isWaiting,
    isInTrouble,
    finishing,
    check,
    choose,
    finish,
    retry,
    go: (n: number) => {
      setKept(null);
      change({ current: n });
    },
    flag: (isFlagged: boolean) => session && change({ flags: { [session.current]: isFlagged } }),
    save: (id: string, isSaved: boolean) => change({ saves: { [id]: isSaved } }),
    /** A choice made after a failed check: the old one must never be sent later. */
    dropKept: (selected: string[]) => {
      const { check: old } = readCopy(set);
      if (old && old.n === current && !sameChoice(old.selected, selected)) writeCopy(set, { check: undefined });
    },
    reload: () => {
      setFailedAt(null);
      setLoads((count) => count + 1);
    },
    takeOver: () => {
      setPhase("loading"); // until the other tab's answers are here
      takeOver();
    },
  };
}
