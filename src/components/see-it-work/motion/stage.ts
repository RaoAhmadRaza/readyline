import { gsap } from "@/lib/motion";
import { steps } from "../steps";
import { Flip, pick, type Direction } from "./setup";

const OUT_SECONDS = 0.25;
const IN_DELAY = 0.2;

/** Puts the navy pill and the dot on a tab. CSS reads both values. Returns a function that scrolls the tab into view. */
export function placeMarker(root: HTMLElement, index: number) {
  const list = root.querySelector<HTMLElement>("[data-tabs]")!;
  const tab = pick(list, "[data-tab-item]")[index];
  list.style.setProperty("--tab-x", `${tab.offsetLeft}px`);
  list.style.setProperty("--tab-w", `${tab.offsetWidth}px`);
  list.setAttribute("data-placed", "");
  return () => list.scrollTo({ left: tab.offsetLeft - (list.clientWidth - tab.offsetWidth) / 2, behavior: "smooth" });
}

/**
 * Moves the card from one step to another. React decides which panel is active; this only animates,
 * and every animation ends with the DOM exactly as React rendered it.
 */
export function createStage(root: HTMLElement) {
  const panels = pick(root, "[data-panel]");
  const labels = pick(root, "[data-step-label]");
  let finishEnter = () => {};
  let finishLeave = () => {};
  let marker: gsap.core.Timeline | undefined;

  /** Runs `build` on a fresh timeline. The returned function jumps to the end and removes every inline style. */
  const run = (build: (tl: gsap.core.Timeline) => void) => {
    let isDone = false;
    const tl = gsap.timeline({ paused: true });
    const context = gsap.context(() => build(tl));
    const finish = () => {
      if (isDone) return;
      isDone = true;
      tl.progress(1);
      tl.kill();
      context.revert();
    };
    tl.eventCallback("onComplete", finish).play();
    return finish;
  };

  const enter = (index: number, direction: Direction, delay = 0) => {
    finishEnter();
    finishEnter = run((tl) => {
      const content = gsap.timeline();
      steps[index].enter(content, panels[index], direction);
      tl.add(content, delay);
      if (delay) tl.from(labels[index], { yPercent: 110 * direction, duration: 0.3, ease: "power3.out" }, 0.1);
    });
  };

  const leave = (index: number, direction: Direction) => {
    const finishContent = finishEnter;
    finishEnter = () => {};
    const finishExit = run((tl) => {
      tl.set([panels[index], labels[index]], { visibility: "visible" }, 0)
        .to(pick(panels[index], ".see-col > *"), { opacity: 0, y: -12 * direction, duration: 0.2, stagger: { amount: OUT_SECONDS - 0.2 }, ease: "power2.in" }, 0)
        .to(labels[index], { yPercent: -110 * direction, duration: 0.3, ease: "power3.in" }, 0);
    });
    finishLeave = () => {
      finishExit();
      finishContent();
    };
  };

  const moveMarker = (index: number) => {
    marker?.progress(1);
    const state = Flip.getState(pick(root, "[data-tab-pill], [data-tab-dot]"));
    const reveal = placeMarker(root, index);
    marker = Flip.from(state, { duration: 0.45, ease: "power3.inOut" });
    gsap.fromTo(pick(root, "[data-tab-hop]"), { y: 0 }, { keyframes: { y: [0, -6, 0] }, duration: 0.45, ease: "none" });
    reveal();
  };

  const settle = () => {
    finishLeave();
    finishLeave = () => {};
    finishEnter();
  };

  return {
    enter,
    settle,
    change(from: number, to: number) {
      const direction = to > from ? 1 : -1;
      finishLeave();
      leave(from, direction);
      enter(to, direction, IN_DELAY);
      moveMarker(to);
    },
    jump(to: number) {
      settle();
      marker?.progress(1);
      placeMarker(root, to)();
    },
    stop() {
      settle();
      marker?.progress(1);
    },
  };
}

export type Stage = ReturnType<typeof createStage>;
