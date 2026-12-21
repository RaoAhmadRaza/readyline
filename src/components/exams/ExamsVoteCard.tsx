"use client";

import type { CSSProperties, FormEvent } from "react";
import { VoteCover } from "@/components/shop/covers/VoteCover";
import { voteOptions } from "@/data/products";
import { useExamVote } from "./useExamVote";

const EMAIL_NOTES = {
  idle: "Optional. One email, when it opens.",
  sending: "Saving…",
  saved: "",
  failed: "Email sign-up isn't open yet. Your vote still counts.",
};

export function ExamsVoteCard() {
  const { picked, setChoice, phase, hasVoted, isEmailGiven, view, vote, emailPhase, sendEmail } = useExamVote();
  const isSending = phase === "sending";
  const pctOf = (id: string) => view.totals?.find((row) => row.id === id)?.pct;
  const showsResults = hasVoted && view.showResults;

  const help =
    phase === "failed"
      ? "Couldn't send your vote. Try again."
      : !hasVoted
        ? "Results appear once enough people vote. No account needed."
        : isEmailGiven
          ? "Thanks, we'll email you when it opens."
          : view.showResults
            ? "Vote counted."
            : "Vote counted. Results appear once enough people vote.";

  const onVote = (event: FormEvent) => {
    event.preventDefault();
    void vote();
  };

  const onEmail = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void sendEmail(String(new FormData(event.currentTarget).get("email")));
  };

  return (
    <section aria-labelledby="vote-title" className="exams-vote">
      <div className="exams-vote-cover">
        <VoteCover />
      </div>
      <div className="exams-vote-body">
        <h2 id="vote-title" className="exams-vote-title">
          Which exam next?
        </h2>
        <p className="exams-vote-text">Vote for the next guide. We&apos;ll email you when it opens.</p>
        <form onSubmit={onVote}>
          <div role="radiogroup" aria-labelledby="vote-title" className="exams-vote-options" data-results={showsResults || undefined}>
            {voteOptions.map(({ id, label }) => {
              const pct = pctOf(id);
              return (
                <label key={id} className="exams-vote-pill" data-picked={picked === id || undefined} style={{ "--pct": `${pct ?? 0}%` } as CSSProperties}>
                  <input
                    type="radio"
                    name="next-exam"
                    value={id}
                    required
                    className="sr-only"
                    checked={picked === id}
                    disabled={hasVoted || isSending}
                    onChange={() => setChoice(id)}
                  />
                  {showsResults && <span className="exams-vote-bar" aria-hidden="true" />}
                  <span className="exams-vote-radio" aria-hidden="true" />
                  <span className="exams-vote-label">{label}</span>
                  {showsResults && pct !== undefined && <span className="exams-vote-pct">{pct}%</span>}
                </label>
              );
            })}
          </div>
          <div className="exams-vote-actions">
            {!hasVoted && (
              <button type="submit" aria-disabled={isSending || undefined} className="exams-vote-button">
                {isSending ? <span role="img" aria-label="Sending your vote" className="exams-spinner" /> : "Vote"}
              </button>
            )}
            <p role="status" className="exams-vote-help">
              {help}
            </p>
          </div>
        </form>

        {hasVoted && !isEmailGiven && (
          <div className="exams-email">
            <form onSubmit={onEmail} className="exams-email-inner">
              <div className="exams-email-row">
                <label htmlFor="vote-email" className="sr-only">
                  Email address
                </label>
                <input
                  id="vote-email"
                  type="email"
                  name="email"
                  required
                  autoComplete="email"
                  maxLength={254}
                  placeholder="you@example.com"
                  aria-describedby="vote-email-note"
                />
                <button type="submit" disabled={emailPhase === "sending"} className="exams-vote-button">
                  Notify me
                </button>
              </div>
              <p id="vote-email-note" role="status" className="exams-vote-help">
                {EMAIL_NOTES[emailPhase]}
              </p>
            </form>
          </div>
        )}
      </div>
    </section>
  );
}
