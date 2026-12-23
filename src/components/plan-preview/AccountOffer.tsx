"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent, type RefObject } from "react";
import { Spinner } from "@/components/question/icons";
import { isEmail, maskEmail, RESEND_SECONDS, type EmailLinkError } from "@/lib/emailLink";
import { AlertIcon, TickIcon } from "./icons";

const BENEFITS = [
  "Your plan on any device, and it adapts when you miss a day",
  "Missed questions come back after 1, 3 and 7 days",
  "10 practice questions a day",
  "Your check answers move into your account",
];

type ErrorKind = "format" | "server" | "rate";
const ERRORS: Record<ErrorKind, string> = {
  format: "That email doesn’t look right.",
  server: "We couldn’t send the email. Try again in a minute.",
  rate: "Too many tries. Wait a few minutes.",
};
const FROM_API: Record<EmailLinkError, ErrorKind> = { invalid_email: "format", send_failed: "server", rate_limited: "rate" };
const SECOND_MS = 1000;

type Phase = { kind: "form" } | { kind: "sent"; email: string; sentAt: number };

async function sendLink(email: string, planId: string): Promise<ErrorKind | null> {
  try {
    const response = await fetch("/api/auth/email-link", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim(), intent: "save-plan", planId }),
    });
    if (response.status === 202) return null;
    const { error } = (await response.json().catch(() => ({}))) as { error?: EmailLinkError };
    return (error && FROM_API[error]) ?? "server";
  } catch (error) {
    console.error("[plan preview] sign-in link failed", error);
    return "server";
  }
}

const ErrorLine = ({ id, kind }: { id: string; kind: ErrorKind }) => (
  <p id={id} className="pp-error">
    <AlertIcon />
    <span>{ERRORS[kind]}</span>
  </p>
);

/** Seconds until "Send again" works; ticks once a second while counting. */
function useCountdown(sentAt: number | null) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (sentAt === null) return;
    const timer = setInterval(() => {
      const time = Date.now();
      setNow(time);
      if (time - sentAt >= RESEND_SECONDS * SECOND_MS) clearInterval(timer);
    }, SECOND_MS);
    return () => clearInterval(timer);
  }, [sentAt]);
  if (sentAt === null) return 0;
  return Math.min(RESEND_SECONDS, Math.max(0, RESEND_SECONDS - Math.floor((now - sentAt) / SECOND_MS)));
}

/** The only sign-up ask a guest sees: email sign-in link, no password, no marketing box. */
export function AccountOffer({ planId, inputRef, isPulsing }: { planId: string; inputRef: RefObject<HTMLInputElement | null>; isPulsing: boolean }) {
  const [phase, setPhase] = useState<Phase>({ kind: "form" });
  const [email, setEmail] = useState("");
  const [error, setError] = useState<ErrorKind | null>(null);
  const [isSending, setSending] = useState(false);
  const [status, setStatus] = useState("");
  const sentAt = phase.kind === "sent" ? phase.sentAt : null;
  const seconds = useCountdown(sentAt);
  const sentTitle = useRef<HTMLHeadingElement>(null);
  // Announced once when it changes; the countdown itself is never read out.
  const liveText = phase.kind === "sent" && seconds === 0 ? "Send again is available." : status;

  const send = async (address: string) => {
    setSending(true);
    setError(null);
    const failure = await sendLink(address, planId);
    setSending(false);
    if (failure) {
      setError(failure);
      if (phase.kind === "form") inputRef.current?.focus();
      return;
    }
    setPhase({ kind: "sent", email: address.trim(), sentAt: Date.now() });
    setStatus(`We sent a link to ${maskEmail(address)}.`);
    requestAnimationFrame(() => sentTitle.current?.focus());
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSending) return;
    // Format is checked on submit only, never while typing.
    if (!isEmail(email)) {
      setError("format");
      inputRef.current?.focus();
      return;
    }
    send(email);
  };

  const editEmail = () => {
    setPhase({ kind: "form" });
    setError(null);
    setStatus("");
    requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    });
  };

  return (
    <section className="pp-offer" aria-labelledby="pp-offer-title" data-pulse={isPulsing || undefined}>
      <p role="status" className="sr-only">
        {liveText}
      </p>
      <div className="pp-offer-face" key={phase.kind}>
        {phase.kind === "form" ? (
          <>
            <h2 id="pp-offer-title" className="pp-offer-title">
              Keep this plan. It’s free.
            </h2>
            <ul className="pp-benefits">
              {BENEFITS.map((line) => (
                <li key={line}>
                  <TickIcon />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
            <form className="pp-form" noValidate onSubmit={submit}>
              <label htmlFor="pp-email" className="pp-label">
                Email
              </label>
              <input
                ref={inputRef}
                id="pp-email"
                type="email"
                name="email"
                autoComplete="email"
                inputMode="email"
                required
                placeholder="you@example.com"
                value={email}
                readOnly={isSending}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? "pp-email-error" : undefined}
                className="pp-input"
                onChange={(event) => setEmail(event.target.value)}
              />
              {error && <ErrorLine id="pp-email-error" kind={error} />}
              <button type="submit" className="pp-pill pp-pill-mint pp-send" aria-busy={isSending}>
                {isSending && <Spinner />}
                Send me a sign-in link
              </button>
            </form>
          </>
        ) : (
          <>
            <h2 id="pp-offer-title" ref={sentTitle} tabIndex={-1} className="pp-offer-title">
              Check your email.
            </h2>
            <p className="pp-sent-text">We sent a link to {maskEmail(phase.email)}. It works for 1 hour.</p>
            <button type="button" className="pp-text-link" onClick={editEmail}>
              Use a different email
            </button>
            <div className="pp-resend">
              <button
                type="button"
                className="pp-pill pp-pill-outline"
                disabled={seconds > 0 || isSending}
                aria-busy={isSending}
                onClick={() => send(phase.email)}
              >
                {isSending && <Spinner />}
                Send again
              </button>
              {seconds > 0 && (
                <span className="pp-resend-wait" aria-hidden="true">
                  available in {seconds} s
                </span>
              )}
            </div>
            {error && <ErrorLine id="pp-resend-error" kind={error} />}
          </>
        )}
      </div>
      <p className="pp-fine">
        No card. No spam. We only email you about your plan, and you can turn that off.{" "}
        <Link href="/privacy" prefetch={false}>
          Privacy
        </Link>{" "}
        ·{" "}
        <Link href="/terms" prefetch={false}>
          Terms
        </Link>
      </p>
    </section>
  );
}
