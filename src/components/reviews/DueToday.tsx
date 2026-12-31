"use client";

import Link from "next/link";
import type { DueView } from "./types";
import { useStart } from "./useStart";

const REASON = "reviews-due-reason";

export function DueToday({ exam, view }: { exam: string; view: DueView }) {
  const { title, detail, starts, newHref, coming, steps, wrong } = view;
  const { start, isOffline, busy, hasFailed, hasChanged } = useStart(exam);
  const isBlocked = isOffline && starts.length > 0;
  return (
    <>
      <section className="reviews-card reviews-main">
        <h1 className="reviews-title" tabIndex={-1}>
          {title}
        </h1>
        {detail && <p className="reviews-sub">{detail}</p>}
        <div className="reviews-starts">
          {starts.map(({ label, limit }, i) => (
            <button
              key={label}
              type="button"
              className={i === 0 ? "reviews-button" : "reviews-button reviews-line"}
              aria-disabled={isOffline || undefined}
              aria-describedby={isBlocked ? REASON : undefined}
              aria-busy={busy === i || undefined}
              onClick={() => start({ from: "due", limit }, i)}
            >
              {label}
            </button>
          ))}
          {starts.length === 0 && (
            <Link href={newHref} className="reviews-button">
              Practise something new
            </Link>
          )}
          <p id={REASON} role="status" className="reviews-reason">
            {isBlocked
              ? "Connect to start your reviews."
              : hasFailed
                ? "We couldn't start your reviews. Try again."
                : hasChanged && "This list has changed. It's up to date now."}
          </p>
        </div>
      </section>
      <div className="reviews-two" data-one={!coming || undefined}>
        <section className="reviews-card reviews-part" aria-labelledby="reviews-how">
          <h2 id="reviews-how" className="reviews-heading">
            How it works
          </h2>
          <ol className="reviews-steps">
            {steps.map((step, i) => (
              <li key={step}>
                <span className="reviews-step" aria-hidden="true">
                  {i + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
          <p className="reviews-wrong">{wrong}</p>
        </section>
        {coming && (
          <section className="reviews-card reviews-part reviews-coming" aria-labelledby="reviews-coming">
            <h2 id="reviews-coming" className="reviews-heading">
              Coming up
            </h2>
            <ol className="reviews-days">
              {coming.map(({ date, day, name, count }) => (
                <li key={date} data-some={count > 0 || undefined}>
                  <span aria-hidden="true">{day}</span>
                  <span className="sr-only">{name}: </span>
                  <b>{count}</b>
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>
    </>
  );
}
