import { useRef, type RefObject } from "react";
import { countMet, rules, type MetFlags } from "@/data/rules";
import { EASE, gsap, prefersReducedMotion, useGSAP } from "@/lib/motion";
import { burst } from "../see-it-work/motion/enter";
import { pick } from "../see-it-work/motion/setup";
import { find, showMet, showUnmet } from "./motion/badge";

/**
 * Moves the badges, the counter and the celebration to match `met`. The lever, lamps and score follow
 * through the switch's own props. Nothing here may overwrite the scroll story's tweens, so each
 * animation stops only the one it started before.
 */
export function usePlayground(scope: RefObject<HTMLElement | null>, met: MetFlags) {
  const shown = useRef(met);
  const badges = useRef<gsap.core.Timeline[]>([]);
  const verdict = useRef<gsap.core.Timeline>(undefined);

  /** `before` is what shows now. Without it, everything is drawn at once. */
  const draw = (next: MetFlags, before?: MetFlags) => {
    const root = scope.current!;
    const speed = before && !prefersReducedMotion() ? 1 : 0;

    pick(root, "[data-rule]").forEach((row, i) => {
      if (next[i] === before?.[i]) return;
      badges.current[i]?.kill();
      const tl = gsap.timeline();
      badges.current[i] = tl;
      tl.set(find(row, next[i] ? "unmet-mark" : "met-mark"), { opacity: 0 });
      if (next[i]) showMet(tl, row, 0, 0.4 * speed);
      else showUnmet(tl, row, 0, 0.45 * speed);
    });

    const isReady = countMet(next) === rules.length;
    const wasReady = before && countMet(before) === rules.length;
    verdict.current?.kill();
    const tl = gsap.timeline();
    verdict.current = tl;
    tl.to(find(root, "digit"), { "--rules-digit": countMet(next), duration: 0.6 * speed, ease: EASE.out }, 0);
    if (isReady === wasReady) return;
    const line = find(root, "underline-path");
    tl.set(find(root, "underline"), { opacity: 1 }, 0)
      .fromTo(line, { drawSVG: isReady ? "0%" : "100%" }, { drawSVG: isReady ? "100%" : "0%", duration: 0.6 * speed, ease: "power2.inOut" }, isReady ? 0.3 * speed : 0)
      .set(find(root, "underline"), { opacity: isReady ? 1 : 0 });
    if (!speed) return;
    tl.fromTo(find(root, "lcd"), { opacity: 1 }, { keyframes: { opacity: [1, 0.2, 1, 0.2, 1] }, duration: 0.25, ease: "none" }, 0.1);
    if (isReady) tl.call(() => burst(root), undefined, 0.35);
  };

  useGSAP(
    () => {
      if (shown.current === met) return;
      const before = shown.current;
      shown.current = met;
      draw(met, before);
    },
    { dependencies: [met], scope },
  );

  return { redraw: () => draw(shown.current) };
}
