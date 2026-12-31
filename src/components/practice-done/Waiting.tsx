"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

/** The page's outline while the set is read, so nothing jumps when it arrives. */
export const Counting = () => (
  <div className="practice-done-in">
    <section className="practice-done-card practice-done-top" aria-busy="true">
      <div role="status">
        <h1 className="practice-done-title">Counting your answers…</h1>
      </div>
      <span className="practice-done-lcd" aria-hidden="true" />
      <span className="practice-done-shape" aria-hidden="true" />
    </section>
  </div>
);

/** The answers are stored; only reading them failed. */
export function NotLoaded() {
  const router = useRouter();
  const [isTrying, startTrying] = useTransition();
  return (
    <div className="practice-done-in">
      <section className="practice-done-card practice-done-top">
        <div role="status">
          <h1 className="practice-done-title">We have your answers.</h1>
        </div>
        <p className="practice-done-note">We couldn&apos;t show how the set went. Nothing is lost.</p>
        <button type="button" className="practice-done-button" aria-busy={isTrying} onClick={() => !isTrying && startTrying(() => router.refresh())}>
          Try again
        </button>
      </section>
    </div>
  );
}
