"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { LOG_OUT_FAILED, LOG_OUT_URL, logOut } from "@/components/app-menu/logOut";
import { AppDialog } from "@/components/app-dialog/AppDialog";
import { SendTrouble } from "@/components/app-dialog/SendTrouble";
import { sendJson, useSending } from "@/components/app-dialog/useSending";
import { AlertIcon } from "@/components/contact/icons";
import { isEmail } from "@/lib/emailLink";
import { Row, RowButton } from "./Row";

const LIFETIME = "It works once, for 1 hour.";
const PROBLEMS = {
  format: "That email doesn't look right.",
  same: "That's already your email.",
  rate: "Too many tries. Wait a few minutes.",
};
type Problem = keyof typeof PROBLEMS;
const FROM_API: Record<string, Problem> = { invalid_email: "format", same_email: "same", rate_limited: "rate" };

type EmailProps = { email: string; sending: ReturnType<typeof useSending>; onSent: (to: string) => void };

function EmailForm({ email, sending, onSent }: EmailProps) {
  const router = useRouter();
  const [address, setAddress] = useState("");
  const [problem, setProblem] = useState<Problem | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const { isOffline, isSending, hasFailed, run } = sending;

  function show(next: Problem) {
    setProblem(next);
    input.current?.focus();
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    const to = address.trim();
    if (!isEmail(to)) return show("format");
    if (to.toLowerCase() === email) return show("same");
    setProblem(null);
    void run(
      async () => {
        await sendJson("POST", "/api/account/email", { email: to });
        onSent(to);
        router.refresh();
      },
      (_, { error }) => {
        const known = FROM_API[String(error)];
        if (known) show(known);
        return known !== undefined;
      },
    );
  }
  return (
    <form onSubmit={submit} noValidate>
      <p className="app-dialog-soft">We send a link to the new address. Your login changes when you open it.</p>
      <label htmlFor="account-email" className="app-dialog-label">
        New email
      </label>
      <input
        ref={input}
        id="account-email"
        className="app-dialog-field"
        type="email"
        autoComplete="email"
        value={address}
        aria-invalid={problem !== null || undefined}
        aria-describedby={problem ? "account-email-error" : undefined}
        onChange={(event) => {
          setAddress(event.target.value);
          setProblem(null);
        }}
      />
      {problem && (
        <p id="account-email-error" role="alert" className="app-dialog-error">
          <AlertIcon />
          <span>{PROBLEMS[problem]}</span>
        </p>
      )}
      <SendTrouble isOffline={isOffline} hasFailed={hasFailed} offline="Connect to send the link." failed="Couldn't send the link. Try again." />
      <div className="app-dialog-choices">
        <button type="submit" className="app-dialog-button" data-mint="" aria-busy={isSending} aria-disabled={isOffline || undefined}>
          {isSending ? "Sending…" : "Send the link"}
        </button>
      </div>
    </form>
  );
}

function EmailRow({ email, newEmail }: { email: string; newEmail: string | null }) {
  const sending = useSending();
  const [isOpen, setIsOpen] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const waiting = sentTo ?? newEmail;
  const close = () => {
    setIsOpen(false);
    sending.reset();
  };
  const open = () => {
    setSentTo(null);
    setIsOpen(true);
  };
  return (
    <>
      <Row
        name="Email"
        hint={waiting ? `Open the link we sent to ${waiting}. Until then, this address stays.` : "We send a link to the new address."}
        action={<RowButton label="Change" what="email" onClick={open} />}
      >
        {email}
      </Row>
      <AppDialog title={sentTo ? "Check your email" : "Change my email"} isOpen={isOpen} isBusy={sending.isSending} onClose={close}>
        {sentTo ? (
          <>
            <p role="status">
              We sent a link to <b className="account-address">{sentTo}</b>. {LIFETIME} Until you open it, you log in with your old address.
            </p>
            <div className="app-dialog-choices">
              <button type="button" className="app-dialog-button" onClick={close} autoFocus>
                Close
              </button>
            </div>
          </>
        ) : (
          <EmailForm email={email} sending={sending} onSent={setSentTo} />
        )}
      </AppDialog>
    </>
  );
}

/** Two forms, so both buttons work without JavaScript too. */
function LogOutRow() {
  const [hasFailed, setHasFailed] = useState(false);
  const isBusy = useRef(false);
  async function leave(event: FormEvent, isEverywhere: boolean) {
    event.preventDefault();
    if (isBusy.current) return;
    isBusy.current = true;
    setHasFailed(false);
    if (await logOut(isEverywhere)) return; // the landing page is on its way
    isBusy.current = false;
    setHasFailed(true);
  }
  return (
    <Row name="Log out">
      <span className="account-buttons">
        <form method="post" action={LOG_OUT_URL} onSubmit={(event) => leave(event, false)}>
          <button type="submit" className="account-button">
            Log out
          </button>
        </form>
        <form method="post" action={LOG_OUT_URL} onSubmit={(event) => leave(event, true)}>
          <input type="hidden" name="everywhere" value="1" />
          <button type="submit" className="account-button">
            Log out on every device
          </button>
        </form>
      </span>
      <span role="status" className="account-note">
        {hasFailed && (
          <span className="account-failed account-below">
            <AlertIcon />
            <span>{LOG_OUT_FAILED}</span>
          </span>
        )}
      </span>
    </Row>
  );
}

export const Login = ({ email, newEmail }: { email: string; newEmail: string | null }) => (
  <dl>
    <EmailRow email={email} newEmail={newEmail} />
    <LogOutRow />
  </dl>
);
