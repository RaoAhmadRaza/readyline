"use client";

import { useEffect, useState } from "react";
import { nextStep } from "./deviceState";
import { useExamState } from "./useExamState";

const KEYBOARD_PX = 150;

/**
 * Phones only (CSS hides it from 768 px). Shows once question 1 has scrolled up out of view, so it never sits with the card's own sticky
 * action row. Hides near the footer and while the on-screen keyboard is open.
 */
export function BottomBar({ slug }: { slug: string }) {
  const step = nextStep(slug, useExamState(slug));
  const [isPastCard, setIsPastCard] = useState(false);
  const [isNearFooter, setIsNearFooter] = useState(false);
  const [isTyping, setIsTyping] = useState(false);

  useEffect(() => {
    const card = document.getElementById("question-1");
    const footer = document.querySelector("[data-exam-footer-sentinel]");
    if (!card || !footer) return;
    const cardWatch = new IntersectionObserver(([entry]) =>
      setIsPastCard(!entry.isIntersecting && entry.boundingClientRect.bottom < 0),
    );
    const footerWatch = new IntersectionObserver(([entry]) => setIsNearFooter(entry.isIntersecting));
    cardWatch.observe(card);
    footerWatch.observe(footer);

    const viewport = window.visualViewport;
    const onResize = () => setIsTyping(window.innerHeight - (viewport?.height ?? window.innerHeight) > KEYBOARD_PX);
    viewport?.addEventListener("resize", onResize);
    return () => {
      cardWatch.disconnect();
      footerWatch.disconnect();
      viewport?.removeEventListener("resize", onResize);
    };
  }, []);

  const isShown = isPastCard && !isNearFooter && !isTyping;

  return (
    <div data-shown={isShown || undefined} className="exam-dock">
      <a href={step.href} className="exam-btn exam-dock-btn">
        {step.label}
      </a>
    </div>
  );
}
