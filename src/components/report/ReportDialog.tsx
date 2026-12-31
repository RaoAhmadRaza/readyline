"use client";

import "@/components/contact/contact.css";
import "./report.css";
import { Dialog } from "@base-ui/react/dialog";
import Link from "next/link";
import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode, type RefObject } from "react";
import { flushSync } from "react-dom";
import { FieldError, Notice } from "@/components/contact/parts";
import { isRef, maskEmail, normalizeRef } from "@/components/contact/rules";
import { wantsLessMovement } from "@/components/look/lookSettings";
import { CheckIcon, InfoIcon } from "@/components/question/icons";
import { useMockSession } from "@/mocks/session";
import { keep, letGo, markReported, recentSends, recordSend, refreshReported, sendReport, settle, wasReported } from "./device";
import { CloudOffIcon } from "./icons";
import {
  buildPayload,
  hasTyped,
  invalidFields,
  isTooLong,
  MESSAGES,
  reportKey,
  REPORTS_PER_HOUR,
  type Field,
  type ReportTarget,
  type Values,
} from "./logic";
import { placeFor } from "./placement";
import { fieldId, ReportFields } from "./ReportFields";
import { useAboveKeyboard, useSheetDrag } from "./useSheet";

export type ReportDialogProps = {
  target: ReportTarget;
  /** The button that opened it: the dialog opens beside its card, and focus goes back to it. */
  trigger: HTMLElement;
  /** After the closing motion. `hasReported`: the card should now say "Reported". */
  onClosed: (hasReported: boolean) => void;
};

type Phase = "form" | "sending" | "sent" | "queued" | "already";
const EMPTY: Values = { ref: "", reason: null, text: "", email: "" };
const RESIZE_MS = 200;

/** A typed code, once looked up. "unreachable" still sends: the server checks the code again. */
type Lookup = { ref: string; status: "found"; stem: string; version: string } | { ref: string; status: "missing" | "unreachable" };

async function lookUp(ref: string): Promise<Lookup> {
  try {
    const response = await fetch(`/api/questions/lookup?ref=${encodeURIComponent(ref)}`, { signal: AbortSignal.timeout(5_000) });
    if (response.status === 404) return { ref, status: "missing" };
    if (!response.ok) return { ref, status: "unreachable" };
    const { stem, version } = await response.json();
    return { ref, status: "found", stem, version };
  } catch {
    return { ref, status: "unreachable" };
  }
}

const keyOf = (target: ReportTarget, typedRef: string) =>
  target.kind === "question"
    ? target.ref
    : target.kind === "guide"
      ? reportKey({ ref: null, sectionSlug: target.sectionSlug, topicId: target.topicId })
      : normalizeRef(typedRef);

export function ReportDialog({ target, trigger, onClosed }: ReportDialogProps) {
  const id = useId();
  const { signedIn: isSignedIn } = useMockSession();
  const [isOpen, setIsOpen] = useState(true);
  const [phase, setPhase] = useState<Phase>(() => (target.kind !== "manual" && wasReported(keyOf(target, "")) ? "already" : "form"));
  const [values, setValues] = useState(EMPTY);
  const [hasTried, setHasTried] = useState(false);
  const [isLimited, setIsLimited] = useState(false);
  const [isOutdated, setIsOutdated] = useState(false);
  const [isDiscarding, setIsDiscarding] = useState(false);
  const [lookup, setLookup] = useState<Lookup | null>(null);
  const [place, setPlace] = useState(() => placeFor(trigger));

  const popup = useRef<HTMLDivElement>(null);
  const isBusy = useRef(false);
  const done = useRef<HTMLButtonElement>(null);
  const thanks = useRef<HTMLHeadingElement>(null);
  const blocked = useRef<HTMLDivElement>(null);
  const field = (name: Field) => document.getElementById(fieldId(id, name));

  const isOver = isTooLong(values.text);
  const typedRef = normalizeRef(values.ref);
  const isMissing = lookup?.status === "missing" && lookup.ref === typedRef;
  const findErrors = (missing: boolean): Field[] => {
    const found = invalidFields(values, { kind: target.kind, isSignedIn });
    return missing && !found.includes("ref") ? ["ref", ...found] : found;
  };
  const errors = hasTried ? findErrors(isMissing) : [];
  const hasReported = phase === "sent" || phase === "queued" || phase === "already";

  useAboveKeyboard(popup);
  useEaseHeight(popup, phase);
  useEffect(() => {
    const update = () => setPlace(placeFor(trigger));
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [trigger]);
  // Before paint: the pressed button is gone, and the dialog itself would take the focus in between.
  useLayoutEffect(() => {
    if (phase === "sent") thanks.current?.focus();
    if (phase === "queued" || phase === "already") done.current?.focus();
  }, [phase]);

  const change = (next: Partial<Values>) => {
    if (phase === "sending") return; // what is being sent is what stays on screen
    setValues((current) => ({ ...current, ...next }));
    const ref = next.ref === undefined ? "" : normalizeRef(next.ref);
    if (isRef(ref) && ref !== lookup?.ref) void lookUp(ref).then(setLookup);
  };

  /** Cancel, Esc, a click outside and a drag down all come here. False: it stays open. */
  function close(): boolean {
    if (phase === "sending") return false;
    if (phase === "form" && hasTyped(values)) {
      setIsDiscarding(true);
      return false;
    }
    setIsOpen(false);
    return true;
  }

  function keepWriting() {
    flushSync(() => setIsDiscarding(false));
    field("text")?.focus();
  }

  const drag = useSheetDrag(popup, close);

  const focusFirst = (fields: Field[]) => field(fields[0])?.focus();

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (isBusy.current || isDiscarding) return;
    if (isOver || isLimited) return blocked.current?.focus();
    flushSync(() => setHasTried(true));
    const wrong = findErrors(isMissing);
    if (wrong.length > 0) return focusFirst(wrong);

    isBusy.current = true;
    setIsOutdated(false);
    setPhase("sending");
    const next = await send();
    isBusy.current = false;
    if (next === "limited") setIsLimited(true);
    if (next === "outdated") setIsOutdated(true);
    if (next === "limited" || next === "missing" || next === "outdated") {
      flushSync(() => setPhase("form"));
      return next === "missing" ? field("ref")?.focus() : blocked.current?.focus();
    }
    markReported(keyOf(target, values.ref));
    // The learner left the page meanwhile: its card can say "Reported" at once.
    if (!popup.current) refreshReported();
    setPhase(next);
  }

  async function send(): Promise<"sent" | "queued" | "already" | "limited" | "missing" | "outdated"> {
    // A typed code is looked up first, unless that already happened while typing.
    const known = target.kind !== "manual" || (lookup?.ref === typedRef && lookup.status !== "unreachable") ? lookup : await lookUp(typedRef);
    if (known !== lookup) setLookup(known);
    if (known?.status === "missing") return "missing";
    if (wasReported(keyOf(target, values.ref))) return "already";
    if (recentSends().length >= REPORTS_PER_HOUR) return "limited";

    const payload = buildPayload(target, values, {
      reportId: crypto.randomUUID(),
      now: new Date(),
      pathname: window.location.pathname,
      isSignedIn,
      manualVersion: known?.status === "found" ? known.version : undefined,
    });
    keep(payload);
    const outcome = await sendReport(payload);
    if (outcome === "limited" || outcome === "notFound" || outcome === "refused") {
      letGo(payload.reportId); // the form still has it
      if (outcome === "limited") return "limited";
      if (outcome === "refused" || target.kind !== "manual") return "outdated";
      setLookup({ ref: typedRef, status: "missing" });
      return "missing";
    }
    settle(payload.reportId, outcome);
    if (outcome === "duplicate") return "already";
    recordSend();
    return outcome === "stored" ? "sent" : "queued";
  }

  const initialFocus = () => (phase === "already" ? done.current : field(target.kind === "manual" ? "ref" : "reason"));
  const style = place.side === "center" ? undefined : ({ "--report-left": `${place.left}px`, "--report-top": `${place.top}px` } as CSSProperties);
  const stem = target.kind === "question" ? target.stemPlain : target.kind === "guide" ? target.sectionTitle : lookup?.status === "found" && lookup.ref === typedRef ? lookup.stem : "";

  return (
    <Dialog.Root
      open={isOpen}
      onOpenChange={(_open, { reason }) => {
        // Esc on "Discard your report?" is the safe choice; a click outside changes nothing there.
        if (!isDiscarding) close();
        else if (reason === "escape-key") keepWriting();
      }}
      onOpenChangeComplete={(open) => !open && onClosed(hasReported)}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="report-backdrop" />
        <Dialog.Popup
          ref={popup}
          className="report-popup"
          data-side={place.side}
          style={style}
          initialFocus={initialFocus}
          finalFocus={() => (hasReported ? false : trigger)}
        >
          <div className="report-head" {...drag}>
            <span className="report-handle" aria-hidden="true" />
            {phase !== "sent" && (
              <>
                <Dialog.Title className="report-title">
                  Report a problem with <Subject target={target} />
                </Dialog.Title>
                <Dialog.Description className="report-stem">{stem}</Dialog.Description>
              </>
            )}
          </div>

          {phase === "sent" && (
            <Sent headingRef={thanks} onLeave={() => setIsOpen(false)}>
              {isSignedIn ? (
                <p className="report-reply">We&apos;ll reply to your account email.</p>
              ) : (
                values.email.trim() && <p className="report-reply">We&apos;ll reply to {maskEmail(values.email)}.</p>
              )}
              <DoneButton onClick={close} />
            </Sent>
          )}
          {(phase === "queued" || phase === "already") && (
            <div className="report-body report-only">
              <div className="report-info" data-tone={phase}>
                {phase === "queued" ? <CloudOffIcon className="report-info-icon" /> : <InfoIcon className="report-info-icon" />}
                <p id={`${id}-info`}>{MESSAGES[phase]}</p>
                <DoneButton buttonRef={done} describedBy={`${id}-info`} onClick={close} />
              </div>
            </div>
          )}
          {(phase === "form" || phase === "sending") && (
            <form noValidate onSubmit={submit} className="report-form">
              <div className="report-body">
                <ReportFields id={id} kind={target.kind} context={target.kind === "question" ? target.context : undefined} values={values} errors={errors} isSignedIn={isSignedIn} onChange={change} />
              </div>
              <div className="report-foot">
                {(isLimited || isOutdated) && (
                  <div ref={blocked} tabIndex={-1} className="report-blocked">
                    <Notice>{isLimited ? MESSAGES.limited : MESSAGES.outdated}</Notice>
                  </div>
                )}
                {isDiscarding ? (
                  <DiscardRow onDiscard={() => setIsOpen(false)} onKeep={keepWriting} />
                ) : (
                  <div className="report-buttons">
                    <button type="button" className="report-cancel" onClick={close}>
                      Cancel
                    </button>
                    <button type="submit" className="report-primary" aria-disabled={isOver || isLimited || phase === "sending" || undefined}>
                      {phase === "sending" ? "Sending…" : "Send report"}
                    </button>
                  </div>
                )}
                {isOver && !isLimited && !isOutdated && (
                  <div ref={blocked} tabIndex={-1} className="report-blocked">
                    <FieldError id={`${id}-long`}>{MESSAGES.long}</FieldError>
                  </div>
                )}
              </div>
            </form>
          )}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Subject({ target }: { target: ReportTarget }) {
  if (target.kind === "question") return <span className="report-code">{target.ref}</span>;
  return target.kind === "guide" ? target.topicTitle : "a question";
}

function DoneButton({ buttonRef, describedBy, onClick }: { buttonRef?: RefObject<HTMLButtonElement | null>; describedBy?: string; onClick: () => void }) {
  return (
    <button ref={buttonRef} type="button" className="report-primary report-done" aria-describedby={describedBy} onClick={onClick}>
      Done
    </button>
  );
}

function Sent({ headingRef, onLeave, children }: { headingRef: RefObject<HTMLHeadingElement | null>; onLeave: () => void; children: ReactNode }) {
  return (
    <div className="report-body report-sent">
      <div className="report-sent-top">
        <span className="report-sent-mark">
          <CheckIcon />
        </span>
        <Dialog.Title ref={headingRef} tabIndex={-1} className="report-thanks">
          Thanks.
        </Dialog.Title>
      </div>
      <p>
        A question checker will look at it. If it&apos;s wrong, we&apos;ll fix it, note it on the{" "}
        <Link href="/corrections" onClick={onLeave}>
          Corrections page
        </Link>
        , and rescore anyone it affected.
      </p>
      {children}
    </div>
  );
}

function DiscardRow({ onDiscard, onKeep }: { onDiscard: () => void; onKeep: () => void }) {
  const keepButton = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => keepButton.current?.focus(), []);
  const id = useId();
  return (
    <div role="group" aria-labelledby={id} className="report-discard">
      <p id={id}>Discard your report?</p>
      <button type="button" className="report-outline" onClick={onDiscard}>
        Discard
      </button>
      <button ref={keepButton} type="button" className="report-primary" aria-describedby={id} onClick={onKeep}>
        Keep writing
      </button>
    </div>
  );
}

/** When the content is swapped, the dialog eases from its old height to the new one. */
function useEaseHeight(popup: RefObject<HTMLDivElement | null>, phase: Phase) {
  const last = useRef({ phase, height: 0 });
  useLayoutEffect(() => {
    const node = popup.current;
    if (!node) return;
    const { phase: before, height } = last.current;
    const isSwap = before === "sending" && phase !== "form" && phase !== "sending";
    if (isSwap && !wantsLessMovement()) {
      node.animate([{ height: `${height}px` }, { height: `${node.offsetHeight}px` }], { duration: RESIZE_MS, easing: "ease-out" });
    }
    last.current = { phase, height: node.offsetHeight };
  }, [popup, phase]);
}
