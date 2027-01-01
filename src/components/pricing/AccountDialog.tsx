"use client";

import { Dialog } from "@base-ui/react/dialog";
import { useRef } from "react";
import { ERRORS } from "@/components/login/linkRules";
import { useEmailLink } from "@/components/login/useEmailLink";
import { LINK_TTL_MS, maskEmail } from "@/lib/emailLink";
import { isSignedInHint } from "@/lib/signedInHint";
import { useReloadOnReturn } from "@/lib/useReloadOnReturn";

const BENEFITS = ["Your plan on any device", "Missed questions come back after 1, 3 and 7 days", "10 practice questions a day"];
const HOURS = LINK_TTL_MS / 3_600_000;

/** The email link of the login page (screen 17). Closing the dialog starts it again. */
function EmailLink() {
  const input = useRef<HTMLInputElement>(null);
  const { phase, email, setEmail, error, isSending, seconds, liveText, sentTitle, submit, resend, editEmail } = useEmailLink(
    { intent: "log-in", next: null },
    input,
  );
  const note = (
    <p id="pricing-email-note" className="pricing-dialog-note" role="alert">
      {error && ERRORS[error]}
    </p>
  );

  return (
    <>
      <p role="status" className="sr-only">
        {liveText}
      </p>
      {phase.kind === "form" ? (
        <>
          <Dialog.Title className="pricing-dialog-title">Create your free account</Dialog.Title>
          <Dialog.Description className="pricing-dialog-text">Email sign-in, no password and no card.</Dialog.Description>
          <ul className="pricing-dialog-list">
            {BENEFITS.map((benefit) => (
              <li key={benefit}>{benefit}</li>
            ))}
          </ul>
          <form className="pricing-dialog-form" onSubmit={submit} noValidate>
            <label htmlFor="pricing-email">Email</label>
            <input
              ref={input}
              id="pricing-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              readOnly={isSending}
              aria-invalid={error === "format" || undefined}
              aria-describedby="pricing-email-note"
              onChange={({ target }) => setEmail(target.value)}
            />
            {note}
            <button type="submit" className="pricing-button pricing-button-mint" aria-busy={isSending || undefined}>
              {isSending ? "Sending…" : "Email me a sign-in link"}
            </button>
          </form>
        </>
      ) : (
        <>
          <Dialog.Title ref={sentTitle} tabIndex={-1} className="pricing-dialog-title">
            Check your email.
          </Dialog.Title>
          <Dialog.Description className="pricing-dialog-text">
            We sent a link to {maskEmail(phase.email)}. It works once, for {HOURS} {HOURS === 1 ? "hour" : "hours"}.
          </Dialog.Description>
          <div className="pricing-dialog-form">
            {note}
            <button
              type="button"
              className="pricing-button pricing-button-outline"
              aria-disabled={seconds > 0 || undefined}
              aria-busy={isSending || undefined}
              onClick={resend}
            >
              {isSending ? "Sending…" : seconds > 0 ? `Send again in ${seconds} s` : "Send again"}
            </button>
          </div>
          <button type="button" className="pricing-dialog-close" onClick={editEmail}>
            Use a different email
          </button>
        </>
      )}
    </>
  );
}

export function AccountDialog() {
  // The link was opened in another tab: this page then shows the account.
  useReloadOnReturn(isSignedInHint);

  return (
    <Dialog.Root>
      <Dialog.Trigger className="pricing-button pricing-button-outline">Create free account</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="pricing-backdrop" />
        <Dialog.Popup className="pricing-dialog">
          <EmailLink />
          <Dialog.Close className="pricing-dialog-close">Not now</Dialog.Close>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
