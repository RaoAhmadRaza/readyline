"use client";

import { useRef } from "react";
import { EASE, gsap, prefersReducedMotion, useGSAP } from "@/lib/motion";

const REST = -12;

/** "B2C only" label. Behaves like the hero's sticker, with its own shape and angle. */
export function OnlySticker() {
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
    <div aria-hidden="true" data-scroll-sticker className="reading-sticker">
      <div
        ref={el}
        data-sticker
        className="reading-sticker-body"
        onPointerEnter={() => turn({ rotation: -4, scale: 1.06, duration: 0.35, ease: EASE.pop })}
        onPointerLeave={() => turn({ rotation: REST, scale: 1, duration: 0.9, ease: EASE.spring })}
        onClick={() => turn({ rotation: REST, scale: 1, duration: 1, ease: EASE.spring }, { rotation: REST - 12 })}
      >
        B2C only
      </div>
    </div>
  );
}
