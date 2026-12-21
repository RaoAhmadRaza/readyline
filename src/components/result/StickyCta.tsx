"use client";

import { useEffect, useState } from "react";

/** Phones only (CSS hides it from 768 px): once the ranked list is reached, until the real button is in view. */
export function StickyCta({ href }: { href: string }) {
  const [hasReachedList, setHasReachedList] = useState(false);
  const [isCtaVisible, setIsCtaVisible] = useState(false);

  useEffect(() => {
    const list = document.querySelector(".result-list");
    const cta = document.querySelector("[data-result-cta]");
    if (!list || !cta) return;
    const listWatch = new IntersectionObserver(([entry]) =>
      setHasReachedList(entry.boundingClientRect.top < window.innerHeight),
    );
    const ctaWatch = new IntersectionObserver(([entry]) =>
      setIsCtaVisible(entry.isIntersecting),
    );
    listWatch.observe(list);
    ctaWatch.observe(cta);
    return () => {
      listWatch.disconnect();
      ctaWatch.disconnect();
    };
  }, []);

  return (
    <div
      className="result-dock"
      data-shown={(hasReachedList && !isCtaVisible) || undefined}
    >
      <a
        href={href}
        className="result-cta result-dock-cta"
        tabIndex={hasReachedList && !isCtaVisible ? undefined : -1}
      >
        Build my study plan <span aria-hidden="true">→</span>
      </a>
    </div>
  );
}
