"use client";

import { useRouter } from "next/navigation";
import { startTransition, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { getSnapshot, ONLINE, subscribe } from "@/components/offline/connection";
import { startSet } from "./api";
import type { StartBody } from "./types";

type State = "idle" | "failed" | "changed" | { busy: number };

/** Starts a set and opens it. `which` tells two buttons on one card apart. */
export function useStart(exam: string) {
  const router = useRouter();
  const isOffline = useSyncExternalStore(subscribe, getSnapshot, () => ONLINE).status === "offline";
  const [state, setState] = useState<State>("idle");
  /** Set in the same moment as the press, so a double click starts one set. */
  const isSending = useRef(false);

  // Next keeps this page in memory after the set opens: Back must not find the button still busy.
  useLayoutEffect(
    () => () => {
      isSending.current = false;
      setState("idle");
    },
    [],
  );

  async function start(body: StartBody, which = 0) {
    if (isSending.current || isOffline || !navigator.onLine) return;
    isSending.current = true;
    setState({ busy: which });
    try {
      const url = await startSet(exam, body);
      startTransition(() => router.push(url));
    } catch (error) {
      isSending.current = false;
      const { status } = error as { status?: number };
      if (status === 404) return window.location.reload(); // the login may have ended
      setState(status === 409 ? "changed" : "failed");
      if (status === 409) router.refresh();
    }
  }

  return { start, isOffline, busy: typeof state === "object" ? state.busy : null, hasFailed: state === "failed", hasChanged: state === "changed" };
}
