"use client";

// One tab runs a mock. The check's useTabClaim works the same way, but its key and channel are fixed to the check.
import { useCallback, useEffect, useRef, useState } from "react";

const HEARTBEAT_MS = 2000;
const STALE_MS = 5000;
const SETTLE_MS = 300;

type Lock = { tab: string; at: number };

function readLock(key: string): Lock | null {
  try {
    const lock = JSON.parse(localStorage.getItem(key) ?? "null");
    return typeof lock?.tab === "string" && typeof lock.at === "number" ? lock : null;
  } catch {
    return null;
  }
}

function writeLock(key: string, tab: string) {
  try {
    localStorage.setItem(key, JSON.stringify({ tab, at: Date.now() }));
  } catch {
    // Storage blocked: the BroadcastChannel alone decides.
  }
}

/** `isOwner` is null until this tab knows. "Use it here" takes the mock back, and the other tab hears it at once. */
export function useMockTab(attempt: string) {
  const [isOwner, setOwner] = useState<boolean | null>(null);
  const owns = useRef(false);
  const tab = useRef("");
  const channel = useRef<BroadcastChannel | null>(null);
  const key = `rl:mock-exam-lock:${attempt}`;

  const setIsOwner = useCallback((value: boolean) => {
    owns.current = value;
    setOwner(value);
  }, []);

  const claim = useCallback(() => {
    writeLock(key, tab.current);
    channel.current?.postMessage({ type: "claim", tab: tab.current });
    setIsOwner(true);
  }, [key, setIsOwner]);

  useEffect(() => {
    tab.current = crypto.randomUUID();
    channel.current = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel(`rl-mock-exam-${attempt}`);
    channel.current?.addEventListener("message", (event: MessageEvent<{ type: string; tab: string }>) => {
      if (event.data?.type === "claim" && event.data.tab !== tab.current) setIsOwner(false);
    });

    let isGone = false;
    const isHeld = () => {
      const lock = readLock(key);
      return lock !== null && Date.now() - lock.at < STALE_MS;
    };
    queueMicrotask(async () => {
      // A tab that was just closed can take a moment to let go.
      if (isHeld()) await new Promise((resolve) => setTimeout(resolve, SETTLE_MS));
      if (isGone) return;
      if (isHeld()) setIsOwner(false);
      else claim();
    });

    const beat = setInterval(() => {
      const lock = readLock(key);
      if (lock && lock.tab !== tab.current && Date.now() - lock.at < STALE_MS) {
        if (owns.current) setIsOwner(false);
      } else if (owns.current) writeLock(key, tab.current);
    }, HEARTBEAT_MS);

    // A refresh or a closed tab lets go at once, so the same tab coming back isn't locked out.
    const release = () => {
      if (readLock(key)?.tab !== tab.current) return;
      try {
        localStorage.removeItem(key);
      } catch {}
    };
    window.addEventListener("pagehide", release);
    return () => {
      isGone = true;
      clearInterval(beat);
      release();
      window.removeEventListener("pagehide", release);
      channel.current?.close();
    };
  }, [attempt, key, claim, setIsOwner]);

  return { isOwner, takeOver: claim };
}
