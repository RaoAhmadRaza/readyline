"use client";

import Link from "next/link";
import { useActionState, useEffect, useId, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { SUPPORT } from "@/config/support";
import { sendContact, type ContactState } from "./actions";
import { recentSends, recordSend } from "./device";
import { CharCount, FieldError, Notice, Sent } from "./parts";
import { countChars, crossing, hasErrors, MESSAGES, normalizeRef, showsRef, topicFrom, validate, type ContactResult, type FieldErrors } from "./rules";

type Values = { topic: string; email: string; message: string; ref: string };

const INITIAL: ContactState = { status: "idle" };
const MAX = SUPPORT.message.max;
const ORDER = ["topic", "email", "message", "ref"] as const;

const noSubscription = () => () => {};
const readTopic = () => new URLSearchParams(location.search).get("topic");
const readRef = () => new URLSearchParams(location.search).get("ref");
const readNothing = () => null;

/** A thrown or hung call counts as a failed send, so the typed message is never lost. */
const withTimeout = <T,>(work: Promise<T>, ms: number) =>
  Promise.race([work, new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timed out")), ms))]);

export function ContactForm() {
  // Without JavaScript the browser posts the form to this action, and the page comes back with its state.
  const [serverState, formAction] = useActionState(sendContact, INITIAL, "/contact");
  const urlTopic = useSyncExternalStore(noSubscription, readTopic, readNothing);
  const urlRef = useSyncExternalStore(noSubscription, readRef, readNothing);

  const [edits, setEdits] = useState<Partial<Values>>({});
  const [result, setResult] = useState<ContactResult>();
  const [hasTried, setTried] = useState(false);
  const [isSending, setSending] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const isBusy = useRef(false);
  const reasonRef = useRef<HTMLParagraphElement>(null);
  const sentRef = useRef<HTMLHeadingElement>(null);
  const id = useId();
  const ids = { topic: `${id}topic`, email: `${id}email`, message: `${id}message`, ref: `${id}ref` };

  const saved = serverState.values;
  const values: Values = {
    topic: edits.topic ?? saved?.topic ?? topicFrom(urlTopic, SUPPORT.topics)?.value ?? SUPPORT.topics[0].value,
    email: edits.email ?? saved?.email ?? "",
    message: edits.message ?? saved?.message ?? "",
    ref: edits.ref ?? saved?.ref ?? (urlRef ? normalizeRef(urlRef) : ""),
  };
  const shown = result ?? serverState;
  const live = validate({ ...values, website: "" }, SUPPORT).errors;
  const errors: FieldErrors = hasTried ? live : shown.status === "invalid" ? shown.errors : {};
  const count = countChars(values.message);
  const isOver = live.message === "long";

  useEffect(() => {
    if (result?.status === "sent") sentRef.current?.focus();
  }, [result]);

  const set = (name: keyof Values, value: string) => setEdits((current) => ({ ...current, [name]: value }));
  const setMessage = (next: string) => {
    const said = crossing(count, countChars(next), MAX);
    if (said) setAnnouncement(said);
    set("message", next);
  };
  const focusFirst = (found: FieldErrors) => {
    const first = ORDER.find((name) => found[name]);
    if (first) document.getElementById(ids[first])?.focus();
  };

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); // with JavaScript, this handler sends; the form's action is the no-JavaScript route
    if (isBusy.current) return;
    if (isOver) return reasonRef.current?.focus();
    flushSync(() => setTried(true));
    if (hasErrors(live)) return focusFirst(live);

    const now = Date.now();
    if (recentSends(now).length >= SUPPORT.rateLimit.perDevicePerHour) return setResult({ status: "limited" });

    const data = new FormData(event.currentTarget);
    data.set("js", "1");
    if (!showsRef(topicFrom(values.topic, SUPPORT.topics))) data.delete("ref"); // a hidden code never leaves the page
    isBusy.current = true;
    setSending(true);
    setResult(undefined);
    let next: ContactState;
    try {
      next = await withTimeout(sendContact(INITIAL, data), SUPPORT.timeoutMs + 2_000);
    } catch {
      next = { status: "failed" };
    }
    isBusy.current = false;
    setSending(false);
    if (next.status === "sent") recordSend(now);
    setResult(next);
    if (next.status === "invalid") focusFirst(next.errors);
  }

  function sendAnother() {
    flushSync(() => {
      setEdits({ topic: values.topic, email: values.email, message: "", ref: "" });
      setResult(undefined);
      setTried(false);
      setAnnouncement("");
    });
    document.getElementById(ids.topic)?.focus();
  }

  if (result?.status === "sent") {
    return <Sent masked={result.masked} reply={SUPPORT.replyPromise} headingRef={sentRef} onAnother={sendAnother} />;
  }

  const describe = (...parts: (string | false)[]) => parts.filter(Boolean).join(" ") || undefined;
  return (
    <form action={formAction} onSubmit={submit} noValidate className="contact-form" aria-label="Contact form">
      <div className="contact-field">
        <label htmlFor={ids.topic}>Topic</label>
        <select id={ids.topic} name="topic" value={values.topic} onChange={(event) => set("topic", event.target.value)} className="contact-input contact-select">
          {SUPPORT.topics.map((topic) => (
            <option key={topic.value} value={topic.value}>
              {topic.label}
            </option>
          ))}
        </select>
      </div>

      <div className="contact-field">
        <label htmlFor={ids.email}>Your email</label>
        <input
          id={ids.email}
          name="email"
          type="email"
          required
          aria-required="true"
          autoComplete="email"
          inputMode="email"
          value={values.email}
          onChange={(event) => set("email", event.target.value)}
          onBlur={(event) => set("email", event.target.value.trim())}
          aria-invalid={errors.email || undefined}
          aria-describedby={describe(!!errors.email && `${ids.email}-error`)}
          className="contact-input"
        />
        {errors.email && <FieldError id={`${ids.email}-error`}>{MESSAGES.email}</FieldError>}
      </div>

      {shown.status === "failed" && (
        <Notice>
          Couldn&apos;t send. Email us at <a href={`mailto:${SUPPORT.email}?subject=Readyline%20support`}>{SUPPORT.email}</a> instead.
        </Notice>
      )}

      <div className="contact-field">
        <label htmlFor={ids.message}>Message</label>
        <textarea
          id={ids.message}
          name="message"
          required
          aria-required="true"
          rows={7}
          value={values.message}
          onChange={(event) => setMessage(event.target.value)}
          aria-invalid={!!errors.message || isOver || undefined}
          aria-describedby={describe(`${ids.message}-count`, errors.message === "short" && `${ids.message}-error`, isOver && `${ids.message}-reason`)}
          className="contact-input contact-textarea"
        />
        <div className="contact-under">
          {errors.message === "short" ? <FieldError id={`${ids.message}-error`}>{MESSAGES.short}</FieldError> : <span />}
          <CharCount id={`${ids.message}-count`} count={count} max={MAX} />
        </div>
        <p role="status" className="sr-only">
          {announcement}
        </p>
      </div>

      {/* Shown only for "A question or answer" (CSS :has, so it works without JavaScript). Kept when hidden, never sent. */}
      <div className="contact-ref">
        <div className="contact-ref-inner">
          <div className="contact-field">
            <label htmlFor={ids.ref}>
              Reference code <span className="contact-optional">(optional)</span>
            </label>
            <input
              id={ids.ref}
              name="ref"
              autoComplete="off"
              spellCheck={false}
              placeholder="#B2C-0142"
              value={values.ref}
              onChange={(event) => set("ref", event.target.value)}
              onBlur={(event) => set("ref", event.target.value.trim() ? normalizeRef(event.target.value) : "")}
              aria-invalid={errors.ref || undefined}
              aria-describedby={describe(`${ids.ref}-hint`, !!errors.ref && `${ids.ref}-error`)}
              className="contact-input contact-mono"
            />
            <p id={`${ids.ref}-hint`} className="contact-hint">
              Shown on every question, next to Report.
            </p>
            {errors.ref && <FieldError id={`${ids.ref}-error`}>{MESSAGES.ref}</FieldError>}
          </div>
        </div>
      </div>

      {/* Bots fill every field; people never see this one. */}
      <div className="contact-trap" aria-hidden="true">
        <label>
          Website
          <input name="website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>

      {shown.status === "limited" && <Notice>{MESSAGES.limited}</Notice>}

      <button type="submit" aria-disabled={isOver || isSending || undefined} className="contact-send">
        {isSending ? "Sending…" : "Send message"}
      </button>
      {isOver && (
        <p id={`${ids.message}-reason`} ref={reasonRef} tabIndex={-1} className="contact-reason">
          {MESSAGES.long}
        </p>
      )}
      <p className="contact-privacy">
        We use your email only to reply. <Link href="/privacy">Privacy</Link>
      </p>
    </form>
  );
}
