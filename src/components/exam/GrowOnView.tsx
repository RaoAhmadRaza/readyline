"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Marks its box once it first comes into view; CSS grows the bars from that. Without JavaScript the bars are full. */
export function GrowOnView({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current!;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      el.setAttribute("data-grown", "");
      observer.disconnect();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={box} data-grow className="exam-grow">
      {children}
    </div>
  );
}
