import type { FormEvent, ReactNode, RefObject } from "react";
import { AlertIcon } from "@/components/contact/icons";
import { CloudOffIcon } from "@/components/report/icons";
import { Spinner } from "@/components/question/icons";
import { isEmail } from "@/lib/emailLink";
import { ERRORS, type ErrorKind } from "./linkRules";
import { useLast } from "./useLast";

export const OFFLINE_TEXT = "You're offline. Connect to get your link.";

/** Appears at once; fades out when it is cleared, keeping its words until it is gone. */
export function ErrorLine({ id, kind }: { id: string; kind: ErrorKind | null }) {
  const words = useLast(kind);
  return (
    <div role="alert" className="login-error-slot" data-open={kind !== null || undefined}>
      <div className="login-clip">
        {words && (
          <p id={id} className="login-error">
            <AlertIcon className="login-error-icon" />
            {ERRORS[words]}
          </p>
        )}
      </div>
    </div>
  );
}

export const OfflineNotice = ({ isOffline }: { isOffline: boolean }) => (
  <div className="login-offline-slot" data-open={isOffline || undefined} aria-hidden={!isOffline}>
    <div className="login-clip">
      <p className="login-offline">
        <CloudOffIcon className="login-offline-icon" />
        {OFFLINE_TEXT}
      </p>
    </div>
  </div>
);

/** The words, or the spinner and "Sending…", in the same place, so the button never changes size. */
export const SendWords = ({ isSending, children }: { isSending: boolean; children: ReactNode }) => (
  <span className="login-words">
    <span data-on={!isSending || undefined} aria-hidden={isSending || undefined}>
      {children}
    </span>
    <span data-on={isSending || undefined} aria-hidden={!isSending || undefined}>
      <Spinner />
      Sending…
    </span>
  </span>
);

type Props = {
  email: string;
  error: ErrorKind | null;
  isSending: boolean;
  isOffline: boolean;
  /** After a form post without JavaScript, the field with the error takes the focus. */
  autoFocus: boolean;
  next: string | null;
  inputRef: RefObject<HTMLInputElement | null>;
  action: (form: FormData) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onEmail: (value: string) => void;
  onValid: () => void;
};

export function EmailLinkForm({ email, error, isSending, isOffline, autoFocus, next, inputRef, action, onSubmit, onEmail, onValid }: Props) {
  const isWrong = error === "format";
  const describedBy = error && (isWrong ? "login-email-error" : "login-send-error");
  return (
    <form className="login-form" action={action} onSubmit={onSubmit} noValidate>
      {next && <input type="hidden" name="next" value={next} />}
      <OfflineNotice isOffline={isOffline} />
      <label htmlFor="login-email" className="login-label">
        Email
      </label>
      <input
        ref={inputRef}
        id="login-email"
        className="login-input"
        type="email"
        name="email"
        autoComplete="email"
        inputMode="email"
        spellCheck={false}
        required
        autoFocus={autoFocus}
        value={email}
        readOnly={isSending}
        aria-invalid={isWrong || undefined}
        aria-describedby={describedBy ?? undefined}
        onChange={(event) => {
          onEmail(event.target.value);
          if (isWrong && isEmail(event.target.value)) onValid();
        }}
      />
      <ErrorLine id="login-email-error" kind={isWrong ? error : null} />
      <button type="submit" className="login-send" aria-busy={isSending || undefined} aria-disabled={isOffline || undefined}>
        <SendWords isSending={isSending}>Send me a sign-in link</SendWords>
      </button>
      <ErrorLine id="login-send-error" kind={isWrong ? null : error} />
    </form>
  );
}
