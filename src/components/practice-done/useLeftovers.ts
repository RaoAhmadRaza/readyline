"use client";

import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState, useTransition } from "react";
import { sendLeftovers } from "@/components/practice/leftovers";
import { isEmpty } from "@/components/practice/progress";
import { readCopy } from "@/components/practice/storage";
import { onReconnect } from "@/components/offline/connection";

const hasAnswers = (set: string) => {
  const { check, unsent } = readCopy(set);
  return check !== undefined || Object.keys(unsent.answers ?? {}).length > 0;
};
const hasAny = (set: string) => hasAnswers(set) || !isEmpty(readCopy(set).unsent);

/**
 * Answers this device still has to send: they go now, and again when the connection returns. Until the server has them
 * the page can't say how the set went.
 */
export function useLeftovers(set: string, isOver: boolean) {
  const router = useRouter();
  const [state, setState] = useState<"none" | "sending" | "failed">("none");
  const [, startTransition] = useTransition();
  const isSending = useRef(false);

  const send = useEffectEvent(async () => {
    if (isSending.current || !hasAny(set)) return;
    isSending.current = true;
    const isMissing = !isOver && hasAnswers(set);
    if (isMissing) setState("sending");
    await sendLeftovers(set);
    isSending.current = false;
    if (hasAnswers(set)) return isMissing && setState("failed");
    // Both together: the score takes the place of "waiting".
    startTransition(() => {
      router.refresh();
      setState("none");
    });
  });

  const [tries, setTries] = useState(0);
  useEffect(() => void Promise.resolve().then(() => send()), [tries]);
  useEffect(() => onReconnect(() => void send()), []);

  return { state, retry: () => setTries((count) => count + 1) };
}
