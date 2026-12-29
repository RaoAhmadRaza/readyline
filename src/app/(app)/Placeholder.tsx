import type { ReactNode } from "react";

/** A signed-in page that isn't built yet. Goes when the last real one arrives. */
export const Placeholder = ({ title, children }: { title: string; children: ReactNode }) => (
  <main className="min-h-dvh bg-cloud text-navy">
    <div className="mx-auto max-w-[640px] px-6 py-20">
      <h1 className="font-display text-4xl font-extrabold">{title}</h1>
      <div className="mt-6 text-lg text-slate">{children}</div>
    </div>
  </main>
);
