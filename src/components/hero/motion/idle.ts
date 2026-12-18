import { gsap } from "@/lib/motion";
import { digitsOf } from "../lcdMotion";
import { selectAnswer } from "./cards";

const WAVE = "sine.inOut";

/** The red lamp's light swells and fades. Created paused. */
export const breatheLamp = (root: Element) =>
  gsap.fromTo(
    root.querySelector("[data-lamp='notyet'] [data-glow]"),
    { opacity: 1, scale: 1.1 },
    { opacity: 0.7, scale: 1, duration: 2.4, ease: WAVE, repeat: -1, yoyo: true, paused: true, immediateRender: false },
  );

/** One digit drops out for a moment, every ten seconds or so. Created paused. */
export const flickerLcd = (root: Element) => {
  const { random } = gsap.utils;
  const lcd = root.querySelector("[data-lcd]")!;
  const flicker = gsap.timeline({ repeat: -1, paused: true, onRepeat: () => void flicker.timeScale(random(0.8, 1.25)) });
  return flicker.call(() => void gsap.fromTo(random(digitsOf(lcd)), { opacity: 0.25 }, { opacity: 1, duration: 0.12, ease: "steps(2)" }), undefined, 9);
};

/** Ambient loops, created paused. Each starts and ends at rest, so starting one never jumps. */
export function createIdle(root: HTMLElement) {
  const $ = gsap.utils.selector(root);
  const { random } = gsap.utils;
  const loop = { repeat: -1, paused: true, ease: "none" } as const;

  const floats = $("[data-float]").map((card, i) => {
    const reach = card.querySelector("[data-tilt]") ? 3 : 6;
    const from = i % 2 ? reach : -reach;
    return gsap.to(card, { ...loop, keyframes: { y: [0, from, -from, 0], easeEach: WAVE }, duration: random(8, 12) });
  });

  const sway = gsap.to($("[data-sticker-sway]"), { ...loop, keyframes: { rotation: [0, 2, -2, 0], easeEach: WAVE }, duration: 5 });

  const replay = gsap.timeline({ repeat: -1, paused: true }).add(selectAnswer(root), 7);

  const loops: gsap.core.Animation[] = [...floats, breatheLamp(root), sway, replay, flickerLcd(root)];
  return { setPlaying: (isPlaying: boolean) => loops.forEach((motion) => motion.paused(!isPlaying)) };
}
