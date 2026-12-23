"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { CheckIcon, CopyIcon } from "./icons";

const COPIED_MS = 2_000;
const noSubscription = () => () => {};
const isMacNow = () => /Mac|iPhone|iPad/.test(navigator.platform);

/** The address as a mailto link, plus a Copy pill. If the clipboard is blocked, the address is selected instead. */
export function CopyEmail({ email }: { email: string }) {
  const [state, setState] = useState<"idle" | "copied" | "manual">("idle");
  const textRef = useRef<HTMLSpanElement>(null);
  const isClient = useSyncExternalStore(noSubscription, () => true, () => false);
  const isMac = useSyncExternalStore(noSubscription, isMacNow, () => false);

  useEffect(() => {
    if (state !== "copied") return;
    const timer = window.setTimeout(() => setState("idle"), COPIED_MS);
    return () => window.clearTimeout(timer);
  }, [state]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(email);
      setState("copied");
    } catch {
      const range = document.createRange();
      range.selectNodeContents(textRef.current!);
      window.getSelection()?.removeAllRanges();
      window.getSelection()?.addRange(range);
      setState("manual");
    }
  }

  const said = state === "copied" ? "Email address copied" : state === "manual" ? `Press ${isMac ? "⌘C" : "Ctrl+C"} to copy` : "";
  return (
    <div className="contact-email-row">
      <p className="contact-email-lead">Or email us directly:</p>
      <a href={`mailto:${email}?subject=Readyline%20support`} className="contact-email">
        <span ref={textRef}>{email}</span>
        <span className="sr-only"> (opens your email app)</span>
      </a>
      {/* Hidden until JavaScript runs: without it the pill could do nothing. */}
      <button type="button" hidden={!isClient} onClick={copy} className="contact-copy" data-copied={state === "copied" || undefined}>
        {state === "copied" ? <CheckIcon className="contact-copy-icon" /> : <CopyIcon className="contact-copy-icon" />}
        {state === "copied" ? "Copied" : "Copy"}
      </button>
      <p role="status" className={state === "manual" ? "contact-copy-hint" : "sr-only"}>
        {said}
      </p>
    </div>
  );
}
