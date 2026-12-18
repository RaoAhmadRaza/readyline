import { useEffect, useRef, type CSSProperties, type FormEvent } from "react";
import { gsap, prefersReducedMotion } from "@/lib/motion";
import { pick } from "../see-it-work/motion/setup";
import { VoteCover } from "./covers/VoteCover";
import { barWidths } from "./shop.logic";
import { useVote } from "./useVote";

const EMAIL_NOTES = {
  empty: "Optional. One email, when it opens.",
  sending: "Saving…",
  saved: "Saved. We'll email you once.",
  failed: "Email sign-up isn't open yet. Please try again later.",
};

export function VoteCard() {
  const { picked, setChoice, isSending, hasVoted, hasFailed, isFresh, results, vote, emailState, sendEmail } = useVote();
  const card = useRef<HTMLElement>(null);
  const thanks = useRef<HTMLParagraphElement>(null);
  const widths = barWidths(results.map(({ pct }) => pct));

  useEffect(() => {
    if (!isFresh) return;
    thanks.current!.focus({ preventScroll: true }); // the button that had focus is gone
    if (prefersReducedMotion()) return;
    pick(card.current!, "[data-pct]").forEach((value) => {
      gsap.from(value, { textContent: 0, snap: { textContent: 1 }, duration: 0.7, ease: "power2.out" });
    });
  }, [isFresh]);

  const onVote = (event: FormEvent) => {
    event.preventDefault();
    void vote();
  };

  const onEmail = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void sendEmail(String(new FormData(event.currentTarget).get("email")));
  };

  return (
    <article ref={card} aria-labelledby="vote-title" className="shop-card shop-vote">
      <VoteCover />
      <div className="shop-card-text">
        <h3 id="vote-title" className="shop-name shop-vote-name">
          Which exam next?
        </h3>
        <p className="shop-vote-text">Vote for the next guide. We&apos;ll email you when it opens.</p>
        <form onSubmit={onVote} className="shop-vote-form">
          <div role="radiogroup" aria-labelledby="vote-title" data-voted={hasVoted || undefined} className="shop-vote-options">
            {results.map(({ id, label, pct }, i) => (
              <label key={id} className="shop-vote-row" style={{ "--bar": widths[i] / 100 } as CSSProperties}>
                <input type="radio" name="next-exam" value={id} required className="sr-only" checked={picked === id} disabled={hasVoted || isSending} onChange={() => setChoice(id)} />
                <span className="shop-vote-bar" />
                <span className="shop-radio" />
                <span className="shop-vote-label">{label}</span>
                <span className="shop-vote-pct">
                  <span data-pct>{pct}</span>%
                </span>
              </label>
            ))}
          </div>
          {hasVoted ? (
            <p ref={thanks} tabIndex={-1} className="shop-thanks">
              Thanks! Want an email when it opens?
            </p>
          ) : (
            <button type="submit" data-button-pop aria-disabled={isSending} className="pill shop-navy shop-vote-button">
              {isSending ? <span role="img" aria-label="Sending your vote" className="shop-spinner" /> : <span className="relative">Vote</span>}
            </button>
          )}
        </form>
        {hasVoted ? (
          <form onSubmit={onEmail} data-fresh={isFresh || undefined} className="shop-email">
            <div className="shop-email-row">
              <input type="email" name="email" required autoComplete="email" maxLength={254} placeholder="you@example.com" aria-label="Email address" aria-describedby="vote-email-note" readOnly={emailState === "saved"} />
              <button type="submit" disabled={emailState === "sending" || emailState === "saved"} className="pill shop-navy">
                <span className="relative">Notify me</span>
              </button>
            </div>
            <p id="vote-email-note" role="status" className="shop-vote-note">
              {EMAIL_NOTES[emailState]}
            </p>
          </form>
        ) : (
          <p className="shop-vote-note">{hasFailed ? "That didn't send. Please try again." : "No account needed"}</p>
        )}
      </div>
      <p role="status" className="sr-only">
        {hasFailed && "Your vote didn't send. Please try again."}
        {isFresh && `Thanks for voting. ${results.map(({ label, pct }) => `${label} ${pct}%`).join(", ")}.`}
      </p>
    </article>
  );
}
