"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { MockNotice } from "./MockNotice";
import { NOT_SENT } from "./MockStrip";

const SHOW_MS = 3_000;

type TimeUpProps = {
  finish: (reason: "time", signal: AbortSignal, onTrouble: () => void) => Promise<string | null>;
  onDone: (resultUrl: string) => void;
};

/** Sends what is there, says so only once the server has it, then opens the result. */
export function TimeUp({ finish, onDone }: TimeUpProps) {
  const [state, setState] = useState<"sending" | "waiting" | "sent">("sending");
  const send = useEffectEvent((signal: AbortSignal) => finish("time", signal, () => setState("waiting")));
  const done = useEffectEvent(onDone);

  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    void send(controller.signal).then((resultUrl) => {
      if (!resultUrl || controller.signal.aborted) return;
      setState("sent");
      timer = setTimeout(() => done(resultUrl), SHOW_MS);
    });
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, []);

  return (
    <MockNotice title="Time's up." look="time">
      <p className="mock-exam-message-line" aria-live="polite">
        {state === "sent" && "Your answers are in."}
        {state === "waiting" && NOT_SENT}
      </p>
    </MockNotice>
  );
}
