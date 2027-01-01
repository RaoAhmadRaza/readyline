"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { getSnapshot, noteFailure, ONLINE, subscribe } from "@/components/offline/connection";
import { startSet } from "@/components/reviews/api";
import { QUESTION_BANK } from "@/config/questionBank";
import { blockedReason, countsFor, initialChoice, seenNote, setLength, startLabel, type StartQuery } from "./logic";
import { SectionList } from "./SectionList";
import { SIZES, type Again, type PracticeChoice, type PracticeMode, type StartFacts } from "./types";

const MODES: { mode: PracticeMode; name: string; detail: string }[] = [
  { mode: "practice", name: "Practice", detail: "see why after each answer" },
  { mode: "exam", name: "Exam style", detail: "see everything at the end" },
];

const noStore = () => () => {};

/** The remembered choice, as stored. */
function readSaved(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // storage blocked: nothing is remembered
  }
}

function parse(saved: string | null): unknown {
  try {
    return JSON.parse(saved ?? "null");
  } catch {
    return null;
  }
}

export function PracticeStart({ facts, query }: { facts: StartFacts; query: StartQuery }) {
  const { exam, rows, freeLeft, reviews, unfinished, hasQuestions } = facts;
  const router = useRouter();
  const key = `rl:practice-choices:${exam.slug}`;
  const saved = useSyncExternalStore(noStore, () => readSaved(key), () => null);
  const [picked, setPicked] = useState<PracticeChoice | null>(null);
  const [starting, setStarting] = useState<"no" | "yes" | "failed">("no");
  const isOffline = useSyncExternalStore(subscribe, getSnapshot, () => ONLINE).status === "offline";
  // Next keeps a page it has left; it mustn't come back still saying "Starting…".
  useEffect(() => () => setStarting("no"), []);

  const choice = picked ?? initialChoice(rows, freeLeft, query, parse(saved));
  const { unseen, total } = countsFor(rows, choice.section);
  const length = setLength(choice.size, freeLeft);
  const reviewsHref = `/exams/${exam.slug}/reviews`;
  const isLimit = freeLeft === 0;
  const again = unfinished?.again;
  const blocked = SIZES.map((size) => blockedReason(size, total, freeLeft)).find(Boolean);
  // A set cut short by the free limit says so, even when no bigger size is in question.
  const sizeNote = blocked ?? (length < choice.size ? `Only ${length} free ${length === 1 ? "question" : "questions"} left today.` : null);
  const seen = seenNote(length, unseen);

  function change(next: Partial<PracticeChoice>) {
    const merged = { ...choice, ...next };
    // A size the new section can't hold falls back to the smallest.
    if (blockedReason(merged.size, countsFor(rows, merged.section).total, freeLeft)) merged.size = SIZES[0];
    setPicked(merged);
    setStarting("no");
    try {
      localStorage.setItem(key, JSON.stringify(merged));
    } catch {
      // Practice still works; the choice just isn't remembered.
    }
  }

  async function start(wanted: Again) {
    if (isOffline || starting === "yes") return;
    setStarting("yes");
    try {
      if ("from" in wanted) return router.push(await startSet(exam.slug, wanted));
      const { section, size, mode } = wanted;
      const response = await fetch("/api/practice", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ exam: exam.slug, section, size: setLength(size, freeLeft), mode }),
        signal: AbortSignal.timeout(10_000),
      });
      // The day's free questions went in another tab: the server's page says what is left.
      if (response.status === 403) {
        setStarting("no");
        return router.refresh();
      }
      if (!response.ok) return setStarting("failed");
      router.push(((await response.json()) as { url: string }).url);
    } catch (error) {
      // The mistakes were cleared in another tab: the server's page no longer offers them.
      if ((error as { status?: number }).status === 409) {
        setStarting("no");
        return router.refresh();
      }
      noteFailure(error);
      setStarting("failed");
    }
  }

  return (
    <main className="practice-start">
      <div className="practice-start-in">
        <h1 className="practice-start-title">What do you want to practise?</h1>

        {unfinished && (
          <section className="practice-start-card practice-start-banner" aria-label="Unfinished set">
            <div>
              <p className="practice-start-banner-title">
                {unfinished.name} · question {unfinished.at} of {unfinished.total}
              </p>
              <p id="practice-start-continue" role="status" className="practice-start-note">
                {isOffline && "Connect to continue this set."}
              </p>
            </div>
            <div className="practice-start-banner-actions">
              <Link
                className="practice-start-outline"
                href={`/exams/${exam.slug}/practice/${unfinished.id}`}
                aria-disabled={isOffline || undefined}
                aria-describedby={isOffline ? "practice-start-continue" : undefined}
                // Following it offline opens the browser's error page.
                onClick={(event) => (isOffline || !navigator.onLine) && event.preventDefault()}
              >
                Continue
              </Link>
              {!isLimit && again && (
                <button type="button" className="practice-start-textbutton" aria-disabled={isOffline || undefined} onClick={() => void start(again)}>
                  Start a new one
                </button>
              )}
            </div>
          </section>
        )}

        {/* At the free limit the card below offers the reviews, so this row would say it twice. */}
        {reviews && !isLimit && (
          <section className="practice-start-card practice-start-banner" aria-label="Reviews">
            <p>
              <strong className="practice-start-banner-title">
                {reviews.count} {reviews.count === 1 ? "review" : "reviews"} due today.
              </strong>{" "}
              About {reviews.minutes} {reviews.minutes === 1 ? "minute" : "minutes"}.
            </p>
            <Link className="practice-start-outline" href={reviewsHref}>
              Start reviews
            </Link>
          </section>
        )}

        {!hasQuestions ? (
          <section className="practice-start-card practice-start-none">
            <p>Practice questions for this exam aren&apos;t ready yet.</p>
            <Link className="practice-start-outline" href={exam.guideHref}>
              Open the guide
            </Link>
          </section>
        ) : (
          <div className="practice-start-grid">
            {/* With the day's questions used up, that comes first: nothing below can be started. */}
            {isLimit && (
              <div className="practice-start-side">
                <div className="practice-start-options">
                  <p className="practice-start-limit">
                    That&apos;s your {QUESTION_BANK.freePerDay} for today. {reviews ? "Reviews and the guide are" : "The guide is"} still open.
                  </p>
                  {reviews && (
                    <Link className="practice-start-primary" href={reviewsHref}>
                      Start reviews
                    </Link>
                  )}
                  <Link className={reviews ? "practice-start-outline" : "practice-start-primary"} href={exam.guideHref}>
                    Open the guide
                  </Link>
                  <p className="practice-start-note">
                    <Link href="/pricing">All practice questions come with full access.</Link>
                  </p>
                </div>
              </div>
            )}
            <SectionList facts={facts} choice={choice} onChange={change} />
            {!isLimit && (
              <div className="practice-start-side">
                <div className="practice-start-options">
                  <fieldset>
                    <legend>How many?</legend>
                    <div className="practice-start-sizes">
                      {SIZES.map((size) => {
                        const isBlocked = blockedReason(size, total, freeLeft) !== null;
                        return (
                          <label key={size} className="practice-start-size">
                            <input
                              type="radio"
                              name="practice-size"
                              checked={choice.size === size}
                              disabled={isBlocked}
                              aria-describedby={isBlocked ? "practice-start-blocked" : undefined}
                              onChange={() => change({ size })}
                            />
                            <span>{size}</span>
                          </label>
                        );
                      })}
                    </div>
                    {sizeNote && (
                      <p id="practice-start-blocked" className="practice-start-note">
                        {sizeNote}
                      </p>
                    )}
                    {seen && <p className="practice-start-note">{seen}</p>}
                  </fieldset>

                  <fieldset>
                    <legend>How?</legend>
                    {MODES.map(({ mode, name, detail }) => (
                      <label key={mode} className="practice-start-mode">
                        <input type="radio" name="practice-mode" className="practice-start-radio" checked={choice.mode === mode} onChange={() => change({ mode })} />
                        <span>
                          <strong>{name}:</strong> {detail}
                        </span>
                      </label>
                    ))}
                  </fieldset>

                  {freeLeft !== null && (
                    <p className="practice-start-note">
                      {freeLeft} of {QUESTION_BANK.freePerDay} free questions left today. <Link href="/pricing">All practice questions come with full access.</Link>
                    </p>
                  )}
                </div>

                <div className="practice-start-go">
                  <button type="button" className="practice-start-primary" aria-disabled={isOffline || undefined} aria-busy={starting === "yes" || undefined} onClick={() => void start(choice)}>
                    {startLabel(choice, rows, freeLeft)}
                  </button>
                  <p role="status" className="practice-start-status">
                    {isOffline ? "Connect to start a new set." : starting === "failed" ? "Couldn't start the set. Try again." : ""}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
