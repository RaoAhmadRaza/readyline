"use client";

import "@/components/login/login.css";
import { useActionState, useEffect, type FormEvent, type RefObject } from "react";
import { loginAction } from "@/components/login/actions";
import { EmailLinkForm, ErrorLine, SendWords } from "@/components/login/EmailLinkForm";
import { NOTHING_YET } from "@/components/login/linkRules";
import { useEmailLink } from "@/components/login/useEmailLink";
import { LINK_TTL_MS, maskEmail } from "@/lib/emailLink";
import { clearSignedInHint, isSignedInHint } from "@/lib/signedInHint";
import { useReloadOnReturn } from "@/lib/useReloadOnReturn";

const HOURS = LINK_TTL_MS / 3_600_000;

type Props = { next: string; isOffline: boolean; inputRef: RefObject<HTMLInputElement | null> };

/** The login of screen 17 inside the order card. The link comes back to this checkout. */
export function EmailFirst({ next, isOffline, inputRef }: Props) {
  const [posted, formAction] = useActionState(loginAction, NOTHING_YET);
  const link = useEmailLink({ intent: "log-in", next }, inputRef, posted);
  const { phase, seconds, isSending, sentTitle } = link;
  const isWaiting = seconds > 0;

  // The server drew this for a guest: drop a leftover hint, then watch for the link being opened in another tab.
  useEffect(clearSignedInHint, []);
  useReloadOnReturn(isSignedInHint);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isOffline) link.submit(event);
  };
  return (
    <div className="checkout-email">
      <p role="status" className="sr-only">
        {link.liveText}
      </p>
      {phase.kind === "form" ? (
        <>
          <p>We&apos;ll email you a link. No password.</p>
          <EmailLinkForm
            email={link.email}
            error={link.error}
            isSending={isSending}
            isOffline={isOffline}
            autoFocus={posted.error !== null}
            next={next}
            inputRef={inputRef}
            action={formAction}
            onSubmit={submit}
            onEmail={link.setEmail}
            onValid={() => link.setError(null)}
          />
        </>
      ) : (
        <>
          <h3 ref={sentTitle} tabIndex={-1} className="checkout-sent-title">
            Check your email.
          </h3>
          <p>
            We sent a link to <span className="login-address">{maskEmail(phase.email)}</span>. It works once, for {HOURS} {HOURS === 1 ? "hour" : "hours"}, and brings you back here.
          </p>
          <div className="login-again-row">
            <button type="button" className="login-again" data-waiting={isWaiting || isOffline || undefined} aria-disabled={isWaiting || isOffline || undefined} aria-busy={isSending || undefined} onClick={() => !isOffline && link.resend()}>
              <SendWords isSending={isSending}>Send again</SendWords>
            </button>
            <span className="login-wait" data-on={isWaiting || undefined} aria-hidden="true">
              available in <span className="login-seconds">{Math.max(1, seconds)}</span> s
            </span>
          </div>
          <ErrorLine id="checkout-again-error" kind={link.error} />
          <button type="button" className="checkout-link" onClick={link.editEmail}>
            Use a different email
          </button>
        </>
      )}
    </div>
  );
}
