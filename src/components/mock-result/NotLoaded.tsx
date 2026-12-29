"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

/** The mock is safe; only reading the result failed. */
export function NotLoaded({ label }: { label: string }) {
  const router = useRouter();
  const [isTrying, startTrying] = useTransition();
  const tryAgain = () => {
    if (!isTrying) startTrying(() => router.refresh());
  };
  return (
    <div className="mock-result-in">
      <section className="mock-result-answer mock-result-failed">
        <p className="mock-result-label">{label}</p>
        <div className="mock-result-says" role="status">
          <h1 className="mock-result-title">We have your answers.</h1>
          <p className="mock-result-note">The result will be here shortly.</p>
        </div>
        <div className="mock-result-next">
          <button type="button" className="mock-result-button" aria-busy={isTrying} onClick={tryAgain}>
            Try again
          </button>
        </div>
      </section>
    </div>
  );
}
