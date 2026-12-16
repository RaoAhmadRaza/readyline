import { EASE, gsap } from "@/lib/motion";

type DemoSteps = { show: (choice: number) => void; reset: () => void; finish: () => void };

const CORRECT = 1;
const WRONG = 0;

/** A ghost tap on a wrong answer, then on the right one. Plays once and is killed by any real input. */
export function createDemo(root: HTMLElement, { show, reset, finish }: DemoSteps) {
  const ripples = root.querySelectorAll("[data-ripple]");
  const isEntering = gsap.isTweening(root.querySelector("[data-phone]"));
  const demo = gsap.timeline({ delay: isEntering ? 2 : 0.8 });
  const tap = (option: number, at?: string) =>
    demo
      .fromTo(ripples[option], { scale: 0, opacity: 0.85 }, { scale: 1, opacity: 0, duration: 0.7, ease: "power2.out", immediateRender: false }, at)
      .call(() => show(option), undefined, "<0.25");

  tap(WRONG);
  demo.call(reset, undefined, "+=2.7");
  tap(CORRECT, "+=0.8");
  demo.call(finish, undefined, "+=1.2");
  return demo;
}

/** Flourishes on top of the CSS state change: the check draws and the badge pops. The shake is CSS. */
export function celebrateAnswer(root: HTMLElement, choice: number) {
  const $ = gsap.utils.selector(root);
  const isRight = choice === CORRECT;

  gsap.from($("[data-badge]"), { opacity: 0, scale: 0.6, duration: 0.45, ease: EASE.pop, delay: 0.12 });
  gsap.fromTo($("[data-option] [data-check]"), { drawSVG: "0%" }, { drawSVG: "100%", duration: 0.3, ease: "power2.out", delay: 0.2 });
  if (!isRight) return;
  gsap.set($("[data-spark]"), { opacity: 1, delay: 0.4 });
  gsap
    .timeline({ delay: 0.4 })
    .fromTo($("[data-spark]"), { drawSVG: "0% 0%" }, { drawSVG: "0% 100%", duration: 0.2, ease: "power2.out" })
    .to($("[data-spark]"), { drawSVG: "100% 100%", duration: 0.3, ease: "power2.in" });
}
