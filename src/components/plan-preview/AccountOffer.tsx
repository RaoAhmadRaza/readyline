"use client";

import Link from "next/link";
import type { RefObject } from "react";
import { ERRORS, type ErrorKind } from "@/components/login/linkRules";
import { useEmailLink } from "@/components/login/useEmailLink";
import { Spinner } from "@/components/question/icons";
import { maskEmail } from "@/lib/emailLink";
import { AlertIcon, TickIcon } from "./icons";

const BENEFITS = [
  "Your plan on any device, and it adapts when you miss a day",
  "Missed questions come back after 1, 3 and 7 days",
  "10 practice questions a day",
  "Your check answers move into your account",
];

const ErrorLine = ({ id, kind }: { id: string; kind: ErrorKind }) => (
  <p id={id} className="pp-error">
    <AlertIcon />
    <span>{ERRORS[kind]}</span>
  </p>
);

/** The only sign-up ask a guest sees: email sign-in link, no password, no marketing box. */
export function AccountOffer({ planId, inputRef, isPulsing }: { planId: string; inputRef: RefObject<HTMLInputElement | null>; isPulsing: boolean }) {
  const { phase, email, setEmail, error, isSending, seconds, liveText, sentTitle, submit, resend, editEmail } = useEmailLink(
    { intent: "save-plan", planId },
    inputRef,
  );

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
                onClick={resend}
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
