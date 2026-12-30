"use client";

import { useListFrame } from "./ListFrame";

/** Nothing about the mocks is lost; only reading them failed. */
export function NotLoaded() {
  const { refresh, isRefreshing } = useListFrame();
  return (
    <section className="mock-start-white mock-start-message" role="status">
      <h2 className="mock-start-heading">We couldn&apos;t load your mocks.</h2>
      <button type="button" className="mock-start-button" aria-busy={isRefreshing || undefined} onClick={() => !isRefreshing && refresh()}>
        Try again
      </button>
    </section>
  );
}
