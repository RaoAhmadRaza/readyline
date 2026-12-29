"use client";

import { useLayoutEffect, useState, type ReactNode } from "react";
import { focusTitle, rememberClosed } from "./close";
import { GoLink } from "./GoLink";
import { CrossIcon } from "./icons";

const ANSWERS = [
  { key: "passed", label: "I passed" },
  { key: "not-this-time", label: "Not this time" },
  { key: "not-yet", label: "I haven't taken it yet" },
];

type DayAfterProps = {
  id: string;
  /** The exam-day page: it opens with the answer chosen. */
  href: string;
  /** What takes its place once it is closed. */
  children: ReactNode;
};

export function DayAfter({ id, href, children }: DayAfterProps) {
  const [isClosed, setIsClosed] = useState(false);

  useLayoutEffect(() => {
    if (isClosed) focusTitle();
  }, [isClosed]);

  function close() {
    rememberClosed(id);
    setIsClosed(true);
  }

  if (isClosed) return <div className="hs-swap">{children}</div>;
  return (
    <section className="hs-card hs-after" aria-labelledby="hs-title">
      <h1 id="hs-title" tabIndex={-1} data-home-title="" className="hs-title">
        How did it go?
      </h1>
      <button type="button" className="hs-close" onClick={close} aria-label="Close this question">
        <CrossIcon />
      </button>
      <ul className="hs-answers">
        {ANSWERS.map(({ key, label }) => (
          <li key={key}>
            <GoLink href={`${href}?answer=${key}`} className="hs-button hs-button-line">
              {label}
            </GoLink>
          </li>
        ))}
      </ul>
    </section>
  );
}
