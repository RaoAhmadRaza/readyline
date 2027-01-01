"use client";

import { Dialog } from "@base-ui/react/dialog";
import { useRouter } from "next/navigation";
import { startTransition, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { getSnapshot, noteFailure, ONLINE, serverError, subscribe } from "@/components/offline/connection";
import { InfoIcon } from "@/components/question/icons";
import { useListFrame } from "./ListFrame";
import type { StartDialogView } from "./types";

const TIMEOUT_MS = 10_000;
const CONNECT = "Connect to start a mock.";

type StartMockProps = { exam: string; n: number; dialog: StartDialogView };

/** The button and the dialog that asks first. Only "Start the clock" starts a mock, and only the server says that it started. */
export function StartMock({ exam, n, dialog }: StartMockProps) {
  const router = useRouter();
  const { refresh, tellOutOfDate, forgetOutOfDate } = useListFrame();
  const isOffline = useSyncExternalStore(subscribe, getSnapshot, () => ONLINE).status === "offline";
  const [isOpen, setIsOpen] = useState(false);
  const [state, setState] = useState<"idle" | "sending" | "failed">("idle");
  /** Set in the same moment as the press, so a double click sends once. */
  const isSending = useRef(false);
  const notNow = useRef<HTMLButtonElement>(null);

  // Next keeps this page in memory after the mock opens: Back must not find the dialog still open and busy.
  useLayoutEffect(
    () => () => {
      isSending.current = false;
      setIsOpen(false);
      setState("idle");
    },
    [],
  );

  function open() {
    if (isOffline) return;
    forgetOutOfDate();
    setState("idle");
    setIsOpen(true);
  }

  async function start() {
    if (isSending.current || isOffline || !navigator.onLine) return;
    isSending.current = true;
    setState("sending");
    try {
      const response = await fetch("/api/mocks", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ exam, number: n }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      // The login may have ended: then the page leads to it. Anything else is a failure to tell.
      if (response.status === 404 && (await fetch("/api/me", { cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) })).status === 401) return window.location.reload();
      if (response.status === 409 || response.status === 403) {
        isSending.current = false;
        setIsOpen(false);
        tellOutOfDate();
        return refresh();
      }
      if (!response.ok) throw serverError("/api/mocks", response.status);
      const { url } = (await response.json()) as { url: string };
      // Still busy until the mock is there, so this page doesn't flash back.
      startTransition(() => router.push(url));
    } catch (error) {
      // Trying again is safe: if the mock did start, the server returns the same one.
      noteFailure(error);
      isSending.current = false;
      setState("failed");
    }
  }

  const isBusy = state === "sending";
  const reason = `mock-start-offline-${n}`;

  return (
    <div className="mock-start-go">
      <button type="button" className="mock-start-button" aria-disabled={isOffline || undefined} aria-describedby={isOffline ? reason : undefined} onClick={open}>
        Start mock {n}
      </button>
      <p id={reason} role="status" className="mock-start-connect">
        {isOffline && CONNECT}
      </p>
      <Dialog.Root open={isOpen} onOpenChange={(next) => !next && !isSending.current && setIsOpen(false)}>
        <Dialog.Portal>
          <Dialog.Backdrop className="mock-start-backdrop" />
          <Dialog.Popup
            className="mock-start-dialog"
            initialFocus={notNow}
            // The Enter that opened this may still be held down: it must not press anything here.
            onKeyDown={(event) => event.repeat && (event.key === "Enter" || event.key === " ") && event.preventDefault()}
          >
            <Dialog.Title className="mock-start-dialog-title">{dialog.title}</Dialog.Title>
            <Dialog.Description render={<div />}>
              <ul className="mock-start-points">
                {dialog.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
              {dialog.refund && (
                <p className="mock-start-refund">
                  <InfoIcon />
                  <span>{dialog.refund}</span>
                </p>
              )}
            </Dialog.Description>
            <p role="status" className="mock-start-trouble">
              {isOffline ? CONNECT : state === "failed" ? "We couldn't open your mock. Try again." : ""}
            </p>
            <div className="mock-start-choices">
              <button ref={notNow} type="button" className="mock-start-not-now" onClick={() => !isSending.current && setIsOpen(false)}>
                Not now
              </button>
              <button type="button" className="mock-start-button mock-start-clock-button" aria-disabled={isOffline || isBusy || undefined} aria-busy={isBusy || undefined} onClick={start}>
                Start the clock
              </button>
            </div>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
