"use client";

import "@/components/login/login.css";
import { useActionState, useRef, type FormEvent } from "react";
import { loginAction } from "@/components/login/actions";
import { EmailLinkForm, OFFLINE_TEXT } from "@/components/login/EmailLinkForm";
import { LinkSent } from "@/components/login/LinkSent";
import { NOTHING_YET } from "@/components/login/linkRules";
import { useEmailLink } from "@/components/login/useEmailLink";
import { useIsOffline } from "@/components/login/useIsOffline";
import { isSignedInHint } from "@/lib/signedInHint";
import { useReloadOnReturn } from "@/lib/useReloadOnReturn";

/** The login of screen 17 under "Practise". The link opens practice (`next`) with this section chosen. */
export function PracticeOffer({ next }: { next: string }) {
  const [posted, formAction] = useActionState(loginAction, NOTHING_YET);
  const inputRef = useRef<HTMLInputElement>(null);
  const link = useEmailLink({ intent: "log-in", next }, inputRef, posted);
  const isOffline = useIsOffline();
  // The link was opened in another tab: "Practise" then goes straight to practice.
  useReloadOnReturn(isSignedInHint);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isOffline) link.submit(event);
  };
  const shared = { email: link.email, error: link.error, isSending: link.isSending, isOffline, next, action: formAction };
  return (
    <div className="gs-offer-login">
      <p role="status" className="sr-only">
        {isOffline ? OFFLINE_TEXT : link.liveText}
      </p>
      {link.phase.kind === "form" ? (
        // The learner just asked for this form, so it takes focus.
        <EmailLinkForm {...shared} autoFocus inputRef={inputRef} onSubmit={submit} onEmail={link.setEmail} onValid={() => link.setError(null)} />
      ) : (
        <LinkSent {...shared} seconds={link.seconds} titleRef={link.sentTitle} onAgain={() => !isOffline && link.resend()} onDifferent={link.editEmail} />
      )}
    </div>
  );
}
