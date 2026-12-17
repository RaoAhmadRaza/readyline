"use client";

import { useRef, type CSSProperties, type ReactNode } from "react";
import { EASE, gsap, prefersReducedMotion, useGSAP } from "@/lib/motion";

type Props = { children?: ReactNode; className?: string; rest?: number; peeled?: number };

/** Peels on hover and wobbles on click. Spread the result on the element that carries the resting tilt. */
export function usePeel(rest: number, peeled: number) {
  const el = useRef<HTMLDivElement>(null);
  const { contextSafe } = useGSAP();

  const turn = (vars: gsap.TweenVars, from?: gsap.TweenVars) => {
    if (prefersReducedMotion()) return;
    contextSafe(() => {
      if (from) gsap.set(el.current, from);
      gsap.to(el.current, { overwrite: "auto", ...vars }); // "auto" lets the intro finish its other properties
    })();
  };
  const peel = () => turn({ rotation: peeled, scale: 1.06, duration: 0.35, ease: EASE.pop });
  const settle = () => turn({ rotation: rest, scale: 1, duration: 0.9, ease: EASE.spring });
  const wobble = () => turn({ rotation: rest, scale: 1, duration: 1, ease: EASE.spring }, { rotation: rest - 12 });

  return { ref: el, onPointerEnter: peel, onPointerLeave: settle, onClick: wobble };
}

export function Sticker({ children = "no sign-up", className = "", rest = -8, peeled = -2 }: Props) {
  const peel = usePeel(rest, peeled);

  return (
    <div aria-hidden="true" data-sticker-sway className={`sticker ${className}`} style={{ "--rest": `${rest}deg` } as CSSProperties}>
      <div data-sticker data-intro className="sticker-body" {...peel}>
        <svg viewBox="0 0 190 92" fill="var(--color-white)" className="block w-full">
          <path d="M28 88C10 88 1 76 3 62C5 48 17 41 29 43C30 27 46 18 61 24C70 5 104-3 122 19C139 10 160 20 162 37C178 36 190 48 188 64C186 80 173 87 160 84C150 93 133 92 124 86C112 93 94 93 84 86C71 92 55 91 46 85C41 87 35 88 28 88Z" />
        </svg>
        <span className="absolute inset-0 grid place-items-center pt-1 text-center font-mono whitespace-nowrap text-navy">{children}</span>
      </div>
    </div>
  );
}
