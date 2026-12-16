"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { Draggable, gsap, prefersReducedMotion, useGSAP } from "@/lib/motion";
import { isSetupReady, nearestCorrect, SECTION_MINIMUM, setup, SETUP_MIN, setupPercent } from "./demoSteps";
import { burst } from "./motion/enter";

const KEYS: Record<string, (correct: number) => number> = {
  ArrowRight: (correct) => correct + 1,
  ArrowUp: (correct) => correct + 1,
  ArrowLeft: (correct) => correct - 1,
  ArrowDown: (correct) => correct - 1,
  Home: () => SETUP_MIN,
  End: () => setup.total,
};

/** Setup's score can be changed here. The verdict follows once the handle is let go. */
export function useWhatIf(isActive: boolean) {
  const row = useRef<HTMLLIElement>(null);
  const badge = useRef<HTMLDivElement>(null);
  const isHeadingReady = useRef(false);
  const flip = useRef<gsap.core.Timeline>(undefined);
  const [correct, setCorrect] = useState<number>(setup.correct);
  const [isReady, setIsReady] = useState(false);
  const [notice, setNotice] = useState("");

  // Coming back to this step starts from the sample data again.
  const [wasActive, setWasActive] = useState(isActive);
  if (isActive !== wasActive) {
    setWasActive(isActive);
    if (isActive) {
      setCorrect(setup.correct);
      setIsReady(false);
      setNotice("");
    }
  }

  const showVerdict = (next: boolean) => {
    if (next === isHeadingReady.current) return;
    isHeadingReady.current = next;
    const swap = () => {
      setIsReady(next);
      setNotice(next ? "Verdict: Ready" : `Verdict: Not yet, Setup is under ${SECTION_MINIMUM}%`);
    };
    flip.current?.kill();
    if (prefersReducedMotion()) {
      swap();
      return;
    }
    const pill = badge.current!.querySelector("[data-flip]");
    flip.current = gsap
      .timeline()
      .to(pill, { rotationX: 90, transformPerspective: 600, duration: 0.16, ease: "power2.in" })
      .call(swap)
      .fromTo(pill, { rotationX: -90 }, { rotationX: 0, duration: 0.45, ease: "back.out(2)", immediateRender: false, clearProps: "transform" });
    if (next) flip.current.call(() => burst(badge.current!), undefined, 0.3);
  };

  const settle = (next: number) => {
    setCorrect(next);
    gsap.to(row.current, { "--p": setupPercent(next), duration: prefersReducedMotion() ? 0 : 0.3, ease: "back.out(1.8)", overwrite: true });
    showVerdict(isSetupReady(next));
  };

  useGSAP(() => {
    const bar = row.current!;
    const handle = bar.querySelector<HTMLElement>("[data-handle]")!;
    const track = bar.querySelector<HTMLElement>("[data-bar-track]")!;
    const bounds = gsap.utils.clamp(setupPercent(SETUP_MIN), 100);
    let from = 0;
    let percent = 0;

    // Draggable moves an element nobody sees; the bar and the handle both read `--p`.
    const [drag] = Draggable.create(document.createElement("div"), {
      trigger: handle,
      type: "x",
      cursor: "grab",
      activeCursor: "grabbing",
      minimumMovement: 1,
      onPress() {
        gsap.killTweensOf(bar);
        percent = Number(gsap.getProperty(bar, "--p"));
        from = percent - (this.x / track.offsetWidth) * 100;
        handle.focus({ preventScroll: true });
      },
      onDrag() {
        percent = bounds(from + (this.x / track.offsetWidth) * 100);
        bar.style.setProperty("--p", String(percent));
        setCorrect(nearestCorrect(percent));
      },
      onRelease: () => settle(nearestCorrect(percent)),
    });
    return () => drag.kill();
  });

  useGSAP(
    () => {
      if (!isActive) return;
      flip.current?.progress(1);
      isHeadingReady.current = false;
      gsap.killTweensOf(row.current);
      row.current!.style.setProperty("--p", String(setupPercent(setup.correct)));
    },
    { dependencies: [isActive] },
  );

  useGSAP(
    () => {
      row.current!.querySelector("[data-percent]")!.textContent = `${setupPercent(correct)}%`;
    },
    { dependencies: [correct, isActive] },
  );

  return { badge, correct, isReady, notice, row, settle };
}

type Props = { correct: number; onSettle: (correct: number) => void };

export function WhatIfSetup({ correct, onSettle }: Props) {
  const handle = useRef<HTMLSpanElement>(null);
  const percent = setupPercent(correct);

  const onKeyDown = (event: KeyboardEvent) => {
    const next = KEYS[event.key]?.(correct);
    if (next === undefined) return;
    event.preventDefault();
    onSettle(Math.min(setup.total, Math.max(SETUP_MIN, next)));
  };
  const reset = () => {
    handle.current!.focus({ preventScroll: true }); // the button is about to disappear
    onSettle(setup.correct);
  };

  return (
    <>
      <span data-handle-slot className="see-handle-slot">
        <span
          ref={handle}
          data-handle
          role="slider"
          tabIndex={0}
          aria-label="What if? Setup score"
          aria-valuemin={SETUP_MIN}
          aria-valuemax={setup.total}
          aria-valuenow={correct}
          aria-valuetext={`Setup ${percent} percent, ${correct} of ${setup.total}`}
          className="see-handle"
          onKeyDown={onKeyDown}
        />
      </span>
      {correct === setup.correct ? (
        <span data-hint aria-hidden="true" className="see-hint">
          Drag Setup →
        </span>
      ) : (
        <button type="button" className="see-reset" onClick={reset}>
          Reset <span aria-hidden="true">↺</span>
        </button>
      )}
    </>
  );
}
