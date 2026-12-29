"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";

/** Longer than the cards' entrance. */
const ARRIVED_MS = 600;
let hasArrived = false;

/** The page's frame. The cards rise only on the first view in this tab; later they fade in, and after Back they stand still. */
export function Arrive({ children, ...rest }: { children: ReactNode; "data-single"?: "" }) {
  const root = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const page = root.current!;
    if (hasArrived && !page.dataset.arrived) page.dataset.arrived = "again";
    const timer = window.setTimeout(() => {
      hasArrived = true;
      page.dataset.arrived = "still";
    }, ARRIVED_MS);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <main ref={root} className="hs-page" {...rest}>
      {children}
    </main>
  );
}
