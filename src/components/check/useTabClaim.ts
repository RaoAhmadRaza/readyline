"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const HEARTBEAT_MS = 2000;
const STALE_MS = 5000;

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

/**
 * One tab runs the check. A tab that opens while another holds a fresh lock loses; "Use this tab instead" takes it
 * back, and the other tab hears it on the BroadcastChannel (or sees the lock change on its next heartbeat).
 */
export function useTabClaim(exam: string) {
  const [isOwner, setOwner] = useState(true);
  const owns = useRef(true);
  const tab = useRef("");
  const channel = useRef<BroadcastChannel | null>(null);
  const key = `rl:check-lock:${exam}`;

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
    channel.current = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel(`rl-check-${exam}`);
    channel.current?.addEventListener("message", (event: MessageEvent<{ type: string; tab: string }>) => {
      if (event.data?.type === "claim" && event.data.tab !== tab.current) setIsOwner(false);
    });

    const held = readLock(key);
    if (held && held.tab !== tab.current && Date.now() - held.at < STALE_MS) setIsOwner(false);
    else claim();

    const beat = setInterval(() => {
      const lock = readLock(key);
      if (lock && lock.tab !== tab.current && Date.now() - lock.at < STALE_MS) setIsOwner(false);
      else if (owns.current) writeLock(key, tab.current);
    }, HEARTBEAT_MS);

    // A refresh or a closed tab lets go at once, so the same tab coming back isn't locked out.
    const release = () => {
      if (readLock(key)?.tab === tab.current) {
        try {
          localStorage.removeItem(key);
        } catch {}
      }
    };
    window.addEventListener("pagehide", release);
    return () => {
      clearInterval(beat);
      release();
      window.removeEventListener("pagehide", release);
      channel.current?.close();
    };
  }, [exam, key, claim, setIsOwner]);

  return { isOwner, takeOver: claim };
}
