"use client";

import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { getSnapshot, onReconnect } from "@/components/offline/connection";
import { sameChoice } from "@/components/question/logic";
import { Finished, MockApi, NotYet } from "./api";
import { ServerClock } from "./clock";
import { overlay, retryDelay, type NoticeMinutes } from "./logic";
import { pause } from "./pause";
import { BATCH, Saver } from "./saver";
import { readCopy, removeCopy, writeCopy, type LocalCopy } from "./storage";
import type { MockChange } from "./types";
import { useMockTab } from "./useMockTab";

export type Phase = "loading" | "failed" | "missing" | "working" | "timeUp";

type Info = { id: string; number: number; needs: number[] };

const isOffline = () => !navigator.onLine || getSnapshot().status === "offline";
const EMPTY: LocalCopy = { answers: {}, flagged: [], current: 1, unsent: [], isClockHidden: false, announced: [] };

/** The attempt: what the server knows, this device's copy, and everything that sends one to the other. */
export function useMockExam(slug: string, attempt: string) {
  const router = useRouter();
  const [clock] = useState(() => new ServerClock());
  const [api] = useState(() => new MockApi(attempt, clock));
  const { isOwner, takeOver } = useMockTab(attempt);

  const [phase, setPhase] = useState<Phase>("loading");
  const [info, setInfo] = useState<Info | null>(null);
  /** What the page shows. `copy` is the same thing, readable at once by whoever writes next. */
  const [shown, setShown] = useState<LocalCopy>(EMPTY);
  const [isInTrouble, setIsInTrouble] = useState(false);
  /** Goes up when the attempt is opened again, so the card starts from the stored answer. */
  const [opened, setOpened] = useState(0);
  const [tries, setTries] = useState(0);
  const copy = useRef<LocalCopy>(EMPTY);
  const saver = useRef<Saver | null>(null);
  const id = useRef<string | null>(null);

  /** Shows the change and writes it to this device in the same moment. */
  function commit(change: Partial<LocalCopy>) {
    copy.current = { ...copy.current, ...change };
    setShown(copy.current);
    if (id.current) writeCopy(id.current, copy.current);
  }

  function leaveFor(resultUrl: string) {
    saver.current?.pause();
    if (id.current) removeCopy(id.current);
    id.current = null; // nothing may write the copy back
    router.replace(resultUrl);
  }

  // ---------- Open: the server's answers, with this device's unsent changes on top.
  const open = useEffectEvent(async (isCancelled: () => boolean) => {
    try {
      let session = await api.session();
      let unsent = readCopy(session.id).unsent ?? [];
      if (isCancelled()) return;
      if (session.exam !== slug) return setPhase("missing");
      if (session.status === "finished") return leaveFor(session.resultUrl!);
      if (isOwner && unsent.length > 0) {
        try {
          // Sent first and read back: another device may have a newer answer to the same question.
          for (let i = 0; i < unsent.length; i += BATCH) await api.save(unsent.slice(i, i + BATCH), readCopy(session.id).current ?? session.current);
          session = await api.session();
          unsent = [];
        } catch (error) {
          if (error instanceof Finished) return leaveFor(error.resultUrl);
        }
        if (isCancelled()) return;
      }
      const local = readCopy(session.id);
      saver.current?.pause();
      saver.current = new Saver(
        {
          send: api.save,
          isOffline,
          onFinished: leaveFor,
          onUpdate: () => {
            commit({ unsent: saver.current!.unsent });
            setIsInTrouble(saver.current!.isInTrouble);
          },
        },
        unsent,
        local.current ?? session.current,
      );
      id.current = isOwner ? session.id : null;
      setInfo({ id: session.id, number: session.number, needs: session.needs });
      commit({
        ...overlay(session.answers, session.flagged, unsent),
        current: local.current ?? session.current,
        unsent,
        isClockHidden: local.isClockHidden === true,
        announced: local.announced ?? [],
      });
      setOpened((count) => count + 1);
      setPhase(session.status === "timeUp" ? "timeUp" : "working");
      if (isOwner && session.status === "running") saver.current.resume();
    } catch (error) {
      if (!isCancelled()) setPhase((error as { status?: number }).status === 404 ? "missing" : "failed");
    }
  });

  const closeHere = useEffectEvent(() => {
    // The other tab has it now: this one stops writing.
    id.current = null;
    saver.current?.pause();
  });

  const isLoaded = info !== null;
  useEffect(() => {
    if (isOwner === null) return;
    if (!isOwner) closeHere();
    if (!isOwner && isLoaded) return;
    let isCancelled = false;
    void Promise.resolve().then(() => open(() => isCancelled));
    return () => {
      isCancelled = true;
    };
    // `isLoaded` is read, not watched: loading must not start another load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOwner, tries]);

  useEffect(() => {
    const onVisibility = () => (document.hidden ? saver.current?.leave() : void saver.current?.flush());
    document.addEventListener("visibilitychange", onVisibility);
    const stop = onReconnect(() => void saver.current?.flush());
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      stop();
      saver.current?.leave();
      saver.current?.pause();
    };
  }, []);

  useEffect(() => {
    // An empty save corrects the clock.
    const timer = setInterval(() => clock.hasJumped() && void saver.current?.flush(), 1_000);
    return () => clearInterval(timer);
  }, [clock]);

  // ---------- What the learner does. After the end, nothing changes.
  const canChange = () => phase === "working" && isOwner === true && id.current !== null && clock.secondsLeft() > 0;

  function add(change: Omit<MockChange, "at">, next: Partial<LocalCopy>) {
    copy.current = { ...copy.current, ...next };
    saver.current!.add({ ...change, at: clock.now() });
  }

  function answer(n: number, selected: string[]) {
    // The card also reports its first choice when it appears.
    if (!canChange() || sameChoice(copy.current.answers[n] ?? [], selected)) return;
    add({ n, selected }, { answers: { ...copy.current.answers, [n]: selected } });
  }

  function flag(n: number, isFlagged: boolean) {
    if (!canChange()) return;
    const rest = copy.current.flagged.filter((other) => other !== n);
    add({ n, isFlagged }, { flagged: isFlagged ? [...rest, n].sort((a, b) => a - b) : rest });
  }

  function moveTo(n: number) {
    if (!canChange()) return;
    copy.current = { ...copy.current, current: n };
    saver.current!.moveTo(n);
  }

  const lock = () => {
    if (phase !== "working" || !isOwner) return;
    saver.current?.pause();
    setPhase("timeUp");
  };

  /** Asks until the server has everything. Resolves with the result's address, or null when `signal` stopped it first. */
  async function finish(reason: "submit" | "time", signal: AbortSignal, onTrouble: () => void) {
    const { current: changes } = saver;
    changes?.pause();
    for (let failures = 1; changes && !signal.aborted; failures++) {
      try {
        while (changes.unsent.length > BATCH) {
          const sending = changes.unsent.slice(0, BATCH);
          await api.save(sending, changes.current);
          changes.unsent = changes.unsent.filter((change) => !sending.includes(change));
        }
        return (await api.finish(changes.unsent, reason)).resultUrl;
      } catch (error) {
        if (error instanceof Finished) return error.resultUrl;
        if (signal.aborted) return null;
        if (error instanceof NotYet) {
          await pause(clock.endsAt - clock.now() + 200, signal);
          continue;
        }
        onTrouble();
        await pause(retryDelay(failures), signal);
      }
    }
    return null;
  }

  return {
    clock,
    api,
    phase,
    info,
    isOwner: isOwner !== false,
    opened,
    copy: shown,
    isInTrouble,
    takeOver: () => {
      setPhase("loading"); // until the server's answers are here, nothing the learner presses could be kept
      takeOver();
    },
    retry: () => {
      setPhase("loading");
      setTries((count) => count + 1);
    },
    answer,
    flag,
    moveTo,
    lock,
    finish,
    keepWorking: () => saver.current?.resume(),
    leaveFor,
    toggleClock: () => commit({ isClockHidden: !copy.current.isClockHidden }),
    markAnnounced: (minutes: NoticeMinutes) => commit({ announced: [...copy.current.announced, minutes] }),
  };
}
