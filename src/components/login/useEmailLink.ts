import { useEffect, useRef, useState, type FormEvent, type RefObject } from "react";
import { isEmail, maskEmail, RESEND_SECONDS, type EmailLinkError } from "@/lib/emailLink";
import { FROM_API, NOTHING_YET, type ErrorKind } from "./linkRules";

const SECOND_MS = 1000;

export type Phase = { kind: "form" } | { kind: "sent"; email: string; sentAt: number };
/** What the link does: keep a guest's plan (screen 8), or log in and go on to `next` (screen 17). */
export type LinkPurpose = { intent: "save-plan"; planId: string } | { intent: "log-in"; next: string | null };
async function sendLink(email: string, purpose: LinkPurpose): Promise<ErrorKind | null> {
  try {
    const response = await fetch("/api/auth/email-link", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim(), ...purpose }),
    });
    if (response.status === 202) return null;
    const { error } = (await response.json().catch(() => ({}))) as { error?: EmailLinkError };
    return (error && FROM_API[error]) ?? "server";
  } catch (error) {
    console.error("[email link] sending failed", error);
    return "server";
  }
}

/** Seconds until "Send again" works; ticks once a second while counting. */
function useCountdown(sentAt: number | null) {
  const [now, setNow] = useState(() => sentAt ?? Date.now());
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

/** The email sign-in form: sending, errors, "Check your email." and the wait before "Send again". The caller draws it. */
export function useEmailLink(purpose: LinkPurpose, inputRef: RefObject<HTMLInputElement | null>, start = NOTHING_YET) {
  const [phase, setPhase] = useState<Phase>(
    start.sentAt === null ? { kind: "form" } : { kind: "sent", email: start.email, sentAt: start.sentAt },
  );
  const [email, setEmail] = useState(start.email);
  const [error, setError] = useState<ErrorKind | null>(start.error);
  const [isSending, setSending] = useState(false);
  const [status, setStatus] = useState("");
  const seconds = useCountdown(phase.kind === "sent" ? phase.sentAt : null);
  const sentTitle = useRef<HTMLHeadingElement>(null);
  // Announced once when it changes; the countdown itself is never read out.
  const liveText = phase.kind === "sent" && seconds === 0 ? "Send again is available." : status;

  const send = async (address: string) => {
    setSending(true);
    setError(null);
    const failure = await sendLink(address, purpose);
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

  const resend = () => {
    if (phase.kind === "sent" && seconds === 0 && !isSending) send(phase.email);
  };

  const editEmail = () => {
    // The reply to a resend would bring this face back.
    if (isSending) return;
    setPhase({ kind: "form" });
    setError(null);
    setStatus("");
    requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    });
  };

  return { phase, email, setEmail, error, setError, isSending, seconds, liveText, sentTitle, submit, resend, editEmail };
}
