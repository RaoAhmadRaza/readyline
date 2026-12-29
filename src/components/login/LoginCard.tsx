"use client";

import "@/components/question/question.css";
import "./login.css";
import Link from "next/link";
import { useActionState, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { useAnnouncer } from "@/components/plan/hooks";
import { clearSignedInHint, isSignedInHint } from "@/lib/signedInHint";
import { useReloadOnReturn } from "@/lib/useReloadOnReturn";
import { loginAction } from "./actions";
import { EmailLinkForm, OFFLINE_TEXT } from "./EmailLinkForm";
import { LinkSent } from "./LinkSent";
import { NOTHING_YET } from "./linkRules";
import { SavedWork } from "./SavedWork";
import { useEmailLink } from "./useEmailLink";

/** The old content fades out, then the new one comes in: 200 ms together. */
const FADE_OUT_MS = 80;
const FADE_IN_MS = 120;
/** A phone would open its keyboard over the page before the learner has read it. */
const DESKTOP = "(min-width: 700px) and (hover: hover)";

const isReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const watchConnection = (listener: () => void) => {
  window.addEventListener("online", listener);
  window.addEventListener("offline", listener);
  return () => {
    window.removeEventListener("online", listener);
    window.removeEventListener("offline", listener);
  };
};

/** One form for logging in and signing up. It never says whether an email has an account. */
export function LoginCard({ next, exams }: { next: string | null; exams: string[] }) {
  const [posted, formAction] = useActionState(loginAction, NOTHING_YET);
  const inputRef = useRef<HTMLInputElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const link = useEmailLink({ intent: "log-in", next }, inputRef, posted);
  const { phase, seconds, sentTitle } = link;
  const isOffline = useSyncExternalStore(watchConnection, () => !navigator.onLine, () => false);
  const { message, announce } = useAnnouncer();

  // The server drew this page, so nobody is signed in: drop a leftover hint before watching for a new one.
  useEffect(clearSignedInHint, []);
  // The link was opened in another tab: the server sends this one on.
  useReloadOnReturn(isSignedInHint);

  useEffect(() => {
    if (window.matchMedia(DESKTOP).matches) inputRef.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    if (isOffline) announce(OFFLINE_TEXT);
  }, [isOffline, announce]);

  /** What is on screen; it follows `phase` once the old content has faded out. */
  const [{ face, isSwapped }, setFace] = useState({ face: phase.kind, isSwapped: false });
  const isLeaving = face !== phase.kind;
  useEffect(() => {
    if (!isLeaving) return;
    const timer = setTimeout(() => setFace({ face: phase.kind, isSwapped: true }), isReducedMotion() ? 0 : FADE_OUT_MS);
    return () => clearTimeout(timer);
  }, [isLeaving, phase.kind]);

  const shown = useRef({ face, height: 0 });
  useLayoutEffect(() => {
    const card = cardRef.current;
    if (!card) return;
    const before = shown.current;
    shown.current = { face, height: card.offsetHeight };
    if (before.face === face) return;
    if (face === "sent") sentTitle.current?.focus({ preventScroll: true });
    else {
      inputRef.current?.focus({ preventScroll: true });
      inputRef.current?.select();
    }
    if (isReducedMotion()) return;
    card.animate([{ height: `${before.height}px` }, { height: `${card.offsetHeight}px` }], { duration: FADE_IN_MS, easing: "ease-out" });
  });

  const whenOnline = (act: () => void) => (isOffline ? announce(OFFLINE_TEXT) : act());
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    whenOnline(() => link.submit(event));
  };

  return (
    <div className="login-card" ref={cardRef}>
      <p role="status" className="sr-only">
        {link.liveText}
      </p>
      <p role="status" className="sr-only">
        {message}
      </p>
      <div className="login-face" key={face} data-leaving={isLeaving || undefined} data-swapped={isSwapped || undefined}>
        {face === "form" ? (
          <>
            <h1 className="login-title">Log in or start free.</h1>
            <p className="login-line">We&apos;ll email you a link. No password.</p>
            <SavedWork exams={exams} />
            <EmailLinkForm
              email={link.email}
              error={link.error}
              isSending={link.isSending}
              isOffline={isOffline}
              autoFocus={posted.error !== null}
              next={next}
              inputRef={inputRef}
              action={formAction}
              onSubmit={submit}
              onEmail={link.setEmail}
              onValid={() => link.setError(null)}
            />
            <p className="login-fine">Free account. No card needed.</p>
            <p className="login-legal">
              <Link href="/privacy" prefetch={false} className="login-link">
                Privacy
              </Link>
              <span aria-hidden="true">·</span>
              <Link href="/terms" prefetch={false} className="login-link">
                Terms
              </Link>
            </p>
          </>
        ) : (
          <LinkSent
            email={link.email}
            seconds={seconds}
            error={link.error}
            isSending={link.isSending}
            isOffline={isOffline}
            next={next}
            titleRef={sentTitle}
            action={formAction}
            onAgain={() => whenOnline(link.resend)}
            onDifferent={link.editEmail}
          />
        )}
      </div>
    </div>
  );
}
