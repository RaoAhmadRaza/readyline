import type { ReactNode } from "react";

export const ListIcon = () => (
  <svg viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
    <path d="M8 5.5h10M8 11h10M8 16.5h10M4 5.5h.01M4 11h.01M4 16.5h.01" />
  </svg>
);

export const Empty = ({ icon, children }: { icon: ReactNode; children: ReactNode }) => (
  <section className="reviews-card reviews-empty">
    <span className="reviews-empty-icon">{icon}</span>
    <h1 tabIndex={-1}>{children}</h1>
  </section>
);
