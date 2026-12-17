import { EASE, gsap, ScrollTrigger, SplitText } from "@/lib/motion";
import { countMet, exampleMet, rules } from "@/data/rules";
import { pick } from "../../see-it-work/motion/setup";
import { find, shake, showMet, showUnmet } from "./badge";

/*
 * One timeline, measured in beats. Beat 0 is the intro and plays while the section slides in, so the screen is
 * never blank when it pins. Beats 1 to 4 judge one rule each while it stays pinned.
 */
const BEATS = rules.length + 1;
const SCREENS_PER_BEAT = 0.45;
const LEAD_IN = 0.5; // beats of scroll before rule 1 and after rule 4
const LAST = rules.length;
const SNAPS = [0, ...rules.map((_, i) => (LEAD_IN + i + 1) / BEATS), 1];
const SCRUB_SECONDS = 0.6;
const DIMMED = 0.45;
/** Degrees the lever swings for each rule that is met. */
const STEP_ANGLE = 15;
const countOfExample = countMet(exampleMet);

const typeIn = (tl: gsap.core.Timeline, line: HTMLElement, at: number, duration: number) => {
  const { chars } = SplitText.create(line, { type: "words,chars", aria: "none" });
  tl.from(chars, { opacity: 0, duration: 0.01, stagger: { amount: duration } }, at);
};

function buildIntro(tl: gsap.core.Timeline, root: HTMLElement) {
  const title = SplitText.create(find(root, "title"), { type: "words,chars", mask: "words", wordsClass: "split-word", aria: "auto" });
  typeIn(tl, find(root, "eyebrow"), 0.25, 0.3);
  tl.from(title.chars, { yPercent: 110, duration: 0.4, ease: EASE.out, stagger: 0.012 }, 0.3)
    .from(find(root, "switch-rise"), { opacity: 0, y: 80, rotationX: 12, transformPerspective: 1200, duration: 0.5, ease: EASE.soft }, 0.4)
    .from(find(root, "counter"), { opacity: 0, duration: 0.25 }, 0.6)
    .from(pick(root, "[data-rule]"), { opacity: 0, y: 24, duration: 0.3, ease: EASE.soft, stagger: 0.06 }, 0.5);
}

function buildRule(tl: gsap.core.Timeline, root: HTMLElement, row: HTMLElement, at: number, counted: number) {
  const digit = find(root, "digit");
  const lever = find(root, "lever-offset");
  const lamp = find(root, "lamp='notyet'").parentElement;
  const isMet = row.dataset.met === "true";
  const angle = (met: number) => (met - countOfExample) * STEP_ANGLE;

  tl.addLabel(`rule-${at}`, at)
    .to(pick(row, "[data-dim]"), { opacity: 1, duration: 0.2 }, at)
    .fromTo(find(row, "scan"), { xPercent: -101 }, { xPercent: isMet ? 0 : -40, duration: 0.3, ease: "power1.inOut" }, at)
    .to(find(row, "pending-mark"), { opacity: 0, duration: 0.1 }, at + 0.32);

  if (isMet) {
    tl.to(find(row, "scan"), { opacity: 0, duration: 0.15 }, at + 0.3);
    showMet(tl, row, at + 0.32, 0.25);
    tl.fromTo(digit, { "--rules-digit": counted }, { "--rules-digit": counted + 1, duration: 0.3, ease: EASE.soft, immediateRender: false }, at + 0.4)
      .to(lever, { rotation: angle(counted + 1), duration: 0.5, ease: at === LAST ? EASE.pop : EASE.spring }, at + 0.4)
      .to(find(root, "lcd"), { keyframes: { opacity: [1, 0.2, 1] }, duration: 0.12, ease: "none" }, at + 0.45);
    return;
  }

  // Not met: the scan stops, the lever tries anyway and is turned down.
  tl.fromTo(find(row, "scan-fail"), { opacity: 0 }, { opacity: 1, duration: 0.05 }, at + 0.3).to(find(row, "scan"), { opacity: 0, duration: 0.2 }, at + 0.55);
  showUnmet(tl, row, at + 0.34, 0.3);
  shake(tl, row, at + 0.6, 0.25);
  tl.to(lever, { rotation: angle(counted + 0.85), duration: 0.14, ease: "power2.in" }, at + 0.5)
    .to(lever, { rotation: angle(counted), duration: 0.3, ease: EASE.spring }, at + 0.64)
    .fromTo(lamp, { opacity: 1 }, { keyframes: { opacity: [1, 0.1, 1, 0.1, 1] }, duration: 0.25, ease: "none", immediateRender: false }, at + 0.66);
}

export function slapSticker(tl: gsap.core.Timeline, root: HTMLElement, at: number, duration: number) {
  tl.from(find(root, "sticker-slap"), { opacity: 0, duration: duration * 0.2 }, at)
    .from(find(root, "sticker-slap"), { y: -60, rotation: -26, scale: 1.3, duration, ease: EASE.spring }, at)
    .from(find(root, "try"), { autoAlpha: 0, duration: duration * 0.4 }, at + duration * 0.5);
}

/** Desktop: the stage stays put while scrolling judges the rules one by one, and scrolling back undoes it. */
export function createStory(root: HTMLElement) {
  const stage = find(root, "stage");
  const rows = pick(root, "[data-rule]");
  const tl = gsap.timeline({ paused: true, defaults: { ease: "none" } });
  let isFinished = false; // someone is using the section, so scrolling leaves it alone

  // The state before any rule is judged.
  gsap.set(pick(root, "[data-dim]"), { opacity: DIMMED });
  gsap.set(pick(root, "[data-pending-mark]"), { opacity: 1 });
  gsap.set(pick(root, "[data-met-mark], [data-unmet-mark]"), { opacity: 0 });
  gsap.set(find(root, "digit"), { "--rules-digit": 0 });
  gsap.set(find(root, "lever-offset"), { rotation: -countOfExample * STEP_ANGLE });

  buildIntro(tl, root);
  rows.forEach((row, i) => buildRule(tl, root, row, i + 1, countMet(exampleMet.slice(0, i))));
  slapSticker(tl, root, LAST + 0.5, 0.45);
  tl.set({}, {}, BEATS); // the last beat is as long as the others

  // Creating a trigger can already call `follow`, before the next one exists.
  let approach: ScrollTrigger | undefined = undefined;
  let pin: ScrollTrigger | undefined = undefined;
  const beatAt = () => {
    const intro = approach?.progress ?? 0;
    return intro < 1 ? intro : 1 + gsap.utils.clamp(0, LAST, (pin?.progress ?? 0) * BEATS - LEAD_IN);
  };
  const follow = (duration: number) => {
    if (!isFinished) gsap.to(tl, { time: beatAt(), duration, ease: EASE.soft, overwrite: true });
  };

  approach = ScrollTrigger.create({ trigger: root, start: "top 75%", end: "top top", refreshPriority: -1, onUpdate: () => follow(SCRUB_SECONDS) });
  pin = ScrollTrigger.create({
    trigger: root,
    pin: stage,
    start: "top top",
    end: () => `+=${window.innerHeight * SCREENS_PER_BEAT * BEATS}`,
    anticipatePin: 1,
    invalidateOnRefresh: true,
    refreshPriority: -1, // section 4 pins above this one, so it is measured first
    snap: { snapTo: SNAPS, duration: { min: 0.3, max: 0.6 }, delay: 0.08, ease: "power2.inOut" },
    onUpdate: () => follow(SCRUB_SECONDS),
    onRefresh: () => follow(0),
  });
  follow(0);

  return {
    finish(isInstant: boolean) {
      isFinished = true;
      gsap.to(tl, { time: BEATS, duration: isInstant ? 0 : 0.4, ease: "none", overwrite: true });
    },
    /** Scrolling tells the story again. */
    release() {
      isFinished = false;
      follow(0);
    },
  };
}

export type Story = ReturnType<typeof createStory>;
