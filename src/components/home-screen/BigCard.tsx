import type { ReactNode } from "react";

type BigCardProps = { title: string; line?: string; children?: ReactNode };

/** The page's main card when there is no task list: one heading, one line, one thing to do. */
export const BigCard = ({ title, line, children }: BigCardProps) => (
  <section className="hs-card hs-big" aria-labelledby="hs-title">
    <h1 id="hs-title" tabIndex={-1} data-home-title="" className="hs-title">
      {title}
    </h1>
    {line && <p className="hs-big-line">{line}</p>}
    {children}
  </section>
);
