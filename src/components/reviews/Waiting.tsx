"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

/** The page's outline while the lists are read, so nothing jumps when they arrive. */
export const ReviewsLoading = () => (
  <div role="status">
    <span className="sr-only">Loading your reviews</span>
    <div className="reviews-shape reviews-shape-tabs" />
    <div className="reviews-shape reviews-shape-main" />
    <div className="reviews-two">
      <div className="reviews-shape reviews-shape-part" />
      <div className="reviews-shape reviews-shape-part" />
    </div>
  </div>
);

export function NotLoaded() {
  const router = useRouter();
  const [isTrying, startTrying] = useTransition();
  return (
    <section className="reviews-card reviews-main">
      <div role="status">
        <h1 className="reviews-title" tabIndex={-1}>
          We couldn&apos;t load your reviews.
        </h1>
      </div>
      <p className="reviews-sub">Nothing is lost.</p>
      <div className="reviews-starts">
        <button type="button" className="reviews-button" aria-busy={isTrying || undefined} onClick={() => !isTrying && startTrying(() => router.refresh())}>
          Try again
        </button>
      </div>
    </section>
  );
}
