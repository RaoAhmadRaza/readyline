import type { FormEvent, RefObject } from "react";
import { LINK_TTL_MS, maskEmail } from "@/lib/emailLink";
import { loginPath } from "@/lib/nextPath";
import { ErrorLine, OfflineNotice, SendWords } from "./EmailLinkForm";
import type { ErrorKind } from "./linkRules";

const HOUR_MS = 3_600_000;
const hours = LINK_TTL_MS / HOUR_MS;
const LIFETIME = `${hours} ${hours === 1 ? "hour" : "hours"}`;

type Props = {
  email: string;
  seconds: number;
  error: ErrorKind | null;
  isSending: boolean;
  isOffline: boolean;
  next: string | null;
  titleRef: RefObject<HTMLHeadingElement | null>;
  action: (form: FormData) => void;
  onAgain: () => void;
  onDifferent: () => void;
};

export function LinkSent({ email, seconds, error, isSending, isOffline, next, titleRef, action, onAgain, onDifferent }: Props) {
  const isWaiting = seconds > 0;
  const again = (event: FormEvent) => {
    event.preventDefault();
    onAgain();
  };
  return (
    <div className="login-sent">
      <h1 className="sr-only">Log in</h1>
      <h2 ref={titleRef} tabIndex={-1} className="login-title">
        Check your email.
      </h2>
      <p className="login-line">
        We sent a link to <span className="login-address">{maskEmail(email)}</span>. It works once, for {LIFETIME}.
      </p>
      <OfflineNotice isOffline={isOffline} />
      <form className="login-again-row" action={action} onSubmit={again}>
        <input type="hidden" name="email" value={email} />
        {next && <input type="hidden" name="next" value={next} />}
        <button
          type="submit"
          className="login-again"
          data-waiting={isWaiting || isOffline || undefined}
          aria-disabled={isWaiting || isOffline || undefined}
          aria-busy={isSending || undefined}
        >
          <SendWords isSending={isSending}>Send again</SendWords>
        </button>
        <span className="login-wait" data-on={isWaiting || undefined} aria-hidden="true">
          available in <span className="login-seconds">{Math.max(1, seconds)}</span> s
        </span>
      </form>
      <ErrorLine id="login-again-error" kind={error} />
      <a
        href={loginPath(next)}
        className="login-link"
        onClick={(event) => {
          event.preventDefault();
          onDifferent();
        }}
      >
        Use a different email
      </a>
    </div>
  );
}
