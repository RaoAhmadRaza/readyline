"use client";

import { useRef } from "react";
import { EASE, gsap, prefersReducedMotion, useGSAP } from "@/lib/motion";

const REST = -8;

/** Stays on every step: the numbers are sample data. */
export function ExampleSticker() {
  const el = useRef<HTMLDivElement>(null);
  const { contextSafe } = useGSAP();

  const turn = (vars: gsap.TweenVars, from?: gsap.TweenVars) => {
    if (prefersReducedMotion()) return;
    contextSafe(() => {
      if (from) gsap.set(el.current, from);
      gsap.to(el.current, { overwrite: "auto", ...vars });
    })();
  };

  return (
    <div data-sticker-intro className="see-sticker">
      <div
        ref={el}
        className="see-sticker-body"
        onPointerEnter={() => turn({ rotation: -3, scale: 1.06, duration: 0.35, ease: EASE.pop })}
        onPointerLeave={() => turn({ rotation: REST, scale: 1, duration: 0.9, ease: EASE.spring })}
        onClick={() => turn({ rotation: REST, scale: 1, duration: 1, ease: EASE.spring }, { rotation: REST - 12 })}
      >
        Example
      </div>
    </div>
  );
}
