import { gsap, ScrollTrigger } from "@/lib/motion";
import { demoSteps, LAST_STEP } from "../demoSteps";
import { pick } from "./setup";

const STEP_COUNT = demoSteps.length;
const SCROLL_PER_STEP = 0.55; // of the screen height
const TITLE_AT = 0.08; // of the screen height
const NAV_CLEARANCE = 72; // the nav comes back when scrolling up
const JUMP_SECONDS = 0.9;
const RETRY_SECONDS = 0.15;
const AUTOPLAY_SECONDS = 4.5;

/** Each step owns an equal share of the scroll; this is the middle of its share. */
const centreOf = (step: number) => (step + 0.5) / STEP_COUNT;
const stepAt = (progress: number) => Math.min(LAST_STEP, Math.floor(progress * STEP_COUNT));
const CENTRES = demoSteps.map((_, i) => centreOf(i));
const SNAPS = [0, ...CENTRES, 1]; // both ends too, so the pin lets go cleanly

export type Mode = {
  /** The learner picked a step by hand. */
  select: (step: number, isInstant: boolean) => void;
  stop: () => void;
};

type Options = { root: HTMLElement; onStep: (step: number) => void };

/** Desktop: the stage stays put while scrolling turns the steps. */
export function createPin({ root, onStep }: Options): Mode {
  const line = root.querySelector<HTMLElement>("[data-progress]")!;
  const tabs = pick(root, "[data-tab-item]");
  let isJumping = false;
  let toLine = (progress: number) => progress;

  // The line's end follows the middle of the active tab, so it meets the dot.
  const measure = () => {
    const { offsetLeft, offsetWidth } = line;
    const stops = [0, ...tabs.map((tab) => (tab.offsetLeft + tab.offsetWidth / 2 - offsetLeft) / offsetWidth), 1];
    toLine = (progress) => {
      const next = Math.max(1, SNAPS.findIndex((snap) => snap >= progress));
      return gsap.utils.mapRange(SNAPS[next - 1], SNAPS[next], stops[next - 1], stops[next], progress);
    };
  };

  const sync = ({ progress }: ScrollTrigger) => {
    gsap.set(line, { "--progress": toLine(progress) });
    if (!isJumping) onStep(stepAt(progress));
  };

  const trigger = ScrollTrigger.create({
    trigger: root.querySelector("[data-title]"),
    pin: root.querySelector("[data-stage]"),
    start: () => `top ${Math.max(window.innerHeight * TITLE_AT, NAV_CLEARANCE)}px`,
    end: () => `+=${window.innerHeight * SCROLL_PER_STEP * STEP_COUNT}`,
    anticipatePin: 1,
    invalidateOnRefresh: true,
    snap: { snapTo: SNAPS, duration: { min: 0.3, max: 0.6 }, delay: 0.08, ease: "power2.inOut" },
    onUpdate: sync,
    onRefresh: (self) => {
      measure();
      sync(self);
    },
  });

  let jump: AbortController | undefined;

  const land = () => {
    jump?.abort();
    isJumping = false;
    sync(trigger);
  };

  /** Lenis may still be gliding from the last wheel turn and pull the page back, so check the landing. */
  const scrollTo = (y: number, duration: number, signal: AbortSignal) => {
    const tween = gsap.to(window, {
      scrollTo: { y, autoKill: false },
      duration,
      ease: "power3.inOut",
      onComplete: () => {
        if (Math.abs(trigger.scroll() - y) > 2) scrollTo(y, RETRY_SECONDS, signal);
        else land();
      },
    });
    signal.addEventListener("abort", () => tween.kill());
  };

  return {
    select(step, isInstant) {
      const y = trigger.start + centreOf(step) * (trigger.end - trigger.start);
      jump?.abort();
      jump = new AbortController();
      const { signal } = jump;
      isJumping = true;
      const snap = trigger.getTween(true); // 0 when nothing is snapping
      if (snap) snap.kill();
      ["wheel", "touchmove", "keydown"].forEach((name) => window.addEventListener(name, land, { signal, capture: true, passive: true }));
      onStep(step);
      scrollTo(y, isInstant ? 0.01 : JUMP_SECONDS, signal);
    },
    stop: () => jump?.abort(),
  };
}

type AutoplayOptions = Options & { getStep: () => number };

/** Tablets and phones: the steps play by themselves until someone takes over or the verdict is reached. */
export function createAutoplay({ root, onStep, getStep }: AutoplayOptions): Mode & { start: () => void } {
  const listeners = new AbortController();
  const { signal } = listeners;
  const holds = new Set(["waiting", "offscreen"]);
  const fill = root.querySelector("[data-tab-fill]");
  let isOver = false;

  const clock = gsap.fromTo(
    fill,
    { scaleX: 0 },
    {
      scaleX: 1,
      duration: AUTOPLAY_SECONDS,
      ease: "none",
      paused: true,
      onComplete: () => {
        const next = getStep() + 1;
        onStep(next);
        if (next >= LAST_STEP) end();
        else clock.restart();
      },
    },
  );

  const hold = (reason: string, isHeld: boolean) => {
    if (isHeld) holds.add(reason);
    else holds.delete(reason);
    if (!isOver) clock.paused(holds.size > 0);
  };

  function end() {
    isOver = true;
    clock.pause();
    gsap.set(fill, { scaleX: 0 });
    listeners.abort();
  }

  // 60% of the card, or most of a screen that is too short to ever show that much.
  const card = root.querySelector<HTMLElement>("[data-card]")!;
  const enough = () => Math.min(card.offsetHeight * 0.6, window.innerHeight * 0.7);
  ScrollTrigger.create({
    trigger: card,
    start: () => `top+=${enough()} bottom`,
    end: () => `bottom-=${enough()} top`,
    invalidateOnRefresh: true,
    onToggle: ({ isActive }) => hold("offscreen", !isActive),
  });
  // Touch also fires pointerenter, but never leaves, so only a real pointer may pause.
  root.addEventListener("pointerenter", ({ pointerType }) => pointerType === "mouse" && hold("hover", true), { signal });
  root.addEventListener("pointerleave", () => hold("hover", false), { signal });
  root.addEventListener("focusin", () => hold("focus", true), { signal });
  root.addEventListener("focusout", () => hold("focus", false), { signal });
  root.addEventListener("click", end, { signal });

  return {
    // The window can shrink out of pin mode on the last step, with nothing left to play.
    start: () => (getStep() >= LAST_STEP ? end() : hold("waiting", false)),
    select(step) {
      end();
      onStep(step);
    },
    stop: end,
  };
}
