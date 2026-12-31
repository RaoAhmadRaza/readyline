"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent, type RefObject } from "react";
import { AppDialog } from "@/components/app-dialog/AppDialog";
import { SendTrouble } from "@/components/app-dialog/SendTrouble";
import { sendJson, useSending } from "@/components/app-dialog/useSending";
import { forgetEverything } from "@/components/app-menu/guestCopies";
import { AlertIcon } from "@/components/contact/icons";

const GONE = ["Your answers", "Your plan", "Your results", "Your saved questions"];
const WRONG_EMAIL = 422;

type FormProps = {
  email: string;
  hasAccess: boolean;
  hasRefundRequest: boolean;
  sending: ReturnType<typeof useSending>;
  keep: RefObject<HTMLButtonElement | null>;
  onClose: () => void;
  onDeleted: () => void;
};

function DeleteForm({ email, hasAccess, hasRefundRequest, sending, keep, onClose, onDeleted }: FormProps) {
  const [typed, setTyped] = useState("");
  const [isWrong, setIsWrong] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const { isOffline, isSending, hasFailed, run } = sending;

  function showWrong() {
    setIsWrong(true);
    input.current?.focus();
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    if (typed.trim().toLowerCase() !== email) return showWrong();
    void run(
      async () => {
        await sendJson("DELETE", "/api/account", { email: typed });
        forgetEverything();
        onDeleted();
      },
      (status) => {
        if (status !== WRONG_EMAIL) return false;
        showWrong();
        return true;
      },
    );
  }
  return (
    <form onSubmit={submit} noValidate>
      <p className="account-list-title">This is deleted:</p>
      <ul className="account-gone">
        {GONE.map((name) => (
          <li key={name}>{name}</li>
        ))}
      </ul>
      <p className="account-kept">
        We keep only what the law requires.{" "}
        <Link href="/privacy" className="app-dialog-link">
          See privacy
        </Link>
      </p>
      {hasAccess && (
        <p className="account-kept">
          {hasRefundRequest ? "Your access ends. We still answer your refund request by email." : "Your access ends without a refund."}{" "}
          <Link href="/refunds" className="app-dialog-link">
            See the refund rule
          </Link>
        </p>
      )}
      <label htmlFor="account-confirm" className="app-dialog-label">
        Type your email to confirm
      </label>
      <input
        ref={input}
        id="account-confirm"
        className="app-dialog-field"
        type="email"
        autoComplete="off"
        value={typed}
        aria-invalid={isWrong || undefined}
        aria-describedby={isWrong ? "account-confirm-error" : undefined}
        onChange={(event) => {
          setTyped(event.target.value);
          setIsWrong(false);
        }}
      />
      {isWrong && (
        <p id="account-confirm-error" role="alert" className="app-dialog-error">
          <AlertIcon />
          <span className="account-address">Type {email} to confirm.</span>
        </p>
      )}
      <SendTrouble isOffline={isOffline} hasFailed={hasFailed} offline="Connect to delete your account." failed="Couldn't delete your account. Nothing has changed. Try again." />
      <div className="app-dialog-choices" data-pair="">
        <button type="submit" className="app-dialog-button" aria-busy={isSending} aria-disabled={isOffline || undefined}>
          {isSending ? "Deleting…" : "Delete my account"}
        </button>
        <button ref={keep} type="button" className="app-dialog-button" onClick={() => !isSending && onClose()}>
          Keep my account
        </button>
      </div>
    </form>
  );
}

/** A full load, so nothing of the account stays in memory. */
const leave = () => window.location.replace("/");

type Props = Pick<FormProps, "email" | "hasAccess" | "hasRefundRequest">;

export function DeleteAccount({ email, hasAccess, hasRefundRequest }: Props) {
  const sending = useSending();
  const [isOpen, setIsOpen] = useState(false);
  const [isDeleted, setIsDeleted] = useState(false);
  const keep = useRef<HTMLButtonElement>(null);
  const close = () => {
    if (isDeleted) return leave();
    setIsOpen(false);
    sending.reset();
  };
  return (
    <>
      <button type="button" className="account-link" aria-haspopup="dialog" onClick={() => setIsOpen(true)}>
        Delete my account
      </button>
      <AppDialog title={isDeleted ? "Your account is deleted." : "Delete my account"} isOpen={isOpen} isBusy={sending.isSending} onClose={close} initialFocus={keep}>
        {isDeleted ? (
          <>
            <p role="status">Your answers, plan, results and saved questions are gone.</p>
            <div className="app-dialog-choices">
              <button type="button" className="app-dialog-button" onClick={leave} autoFocus>
                Go to the start page
              </button>
            </div>
          </>
        ) : (
          <DeleteForm email={email} hasAccess={hasAccess} hasRefundRequest={hasRefundRequest} sending={sending} keep={keep} onClose={close} onDeleted={() => setIsDeleted(true)} />
        )}
      </AppDialog>
    </>
  );
}
