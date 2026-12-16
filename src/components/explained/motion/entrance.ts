import { EASE, gsap, ScrollTrigger, SplitText } from "@/lib/motion";
import { countLoss } from "./ranking";

type Pose = { rotationY: number; rotationX: number; rotation: number; y: number };

const onceVisible = (trigger: Element, start: string, play: () => void) =>
  ScrollTrigger.create({ trigger, start, once: true, onEnter: play });

/** Splits only when it plays, and puts the plain text back afterwards. */
function enterText(row: HTMLElement, delay: number) {
  const $ = gsap.utils.selector(row);
  const eyebrow = SplitText.create($("[data-eyebrow]"), { type: "words,chars", aria: "none" });
  const title = SplitText.create($("[data-split]"), { type: "words,chars", mask: "words", wordsClass: "split-word", aria: "none" });
  const body = SplitText.create($("[data-body]"), { type: "words", aria: "none" });
  const underline = $("[data-underline-path]");
  const text = gsap
    .timeline({ delay, onComplete: () => [eyebrow, title, body].forEach((split) => split.revert()) })
    .set($("[data-eyebrow], [data-title], [data-body]"), { clearProps: "opacity" })
    .from(eyebrow.chars, { opacity: 0, y: 12, duration: 0.5, ease: EASE.soft, stagger: 0.015 }, 0)
    .from(title.chars, { yPercent: 110, duration: 0.9, ease: EASE.out, stagger: 0.02 }, 0.1)
    .from(body.words, { opacity: 0, y: 16, duration: 0.5, ease: EASE.soft, stagger: 0.015 }, 0.6);
  if (underline.length) text.fromTo(underline, { drawSVG: "0%" }, { drawSVG: "100%", duration: 0.7, ease: "power2.inOut", clearProps: "strokeDasharray,strokeDashoffset" }, 0.8);
  return text;
}

/** Swings the phone to the resting pose the stylesheet gives it at this screen size. */
function enterPhone(box: HTMLElement, from: Pose) {
  const phone = box.querySelector<HTMLElement>("[data-phone]")!;
  const style = getComputedStyle(phone);
  const rest = (name: string) => Number.parseFloat(style.getPropertyValue(name));
  const isFlat = rest("--ry") === 0; // phones tilt only in the plane of the screen
  const start = isFlat ? { ...from, rotationY: 0, rotationX: 0 } : from;
  return gsap.fromTo(
    phone,
    { ...start, opacity: 0 },
    { rotationY: rest("--ry"), rotationX: rest("--rx"), rotation: rest("--rz"), y: 0, opacity: 1, duration: 1.2, ease: EASE.out, clearProps: "transform,opacity" },
  );
}

/** Hides what will enter, then plays each part the first time it scrolls into view. */
export function bindEntrances(root: HTMLElement) {
  const $ = gsap.utils.selector(root);
  const find = (selector: string) => root.querySelector<HTMLElement>(selector)!;
  gsap.set($("[data-eyebrow], [data-title], [data-body], [data-phone], [data-toggle]"), { opacity: 0 });

  const questionRow = find('[data-explained-row="question"]');
  const questionBox = find('[data-phone-box="question"]');
  const pointsRow = find('[data-explained-row="points"]');
  const pointsBox = find('[data-phone-box="points"]');

  onceVisible(questionRow, "top 75%", () => void enterText(questionRow, 0));
  onceVisible(questionBox, "top 75%", () => {
    gsap
      .timeline()
      .add(enterPhone(questionBox, { rotationY: -35, rotationX: 24, rotation: -10, y: 80 }), 0.2)
      .from($("[data-sticker]"), { opacity: 0, y: -60, rotation: -40, scale: 1.3, duration: 0.9, ease: EASE.spring }, 1.1)
      .from($("[data-option]"), { opacity: 0, y: 14, duration: 0.5, ease: EASE.soft, stagger: 0.07, clearProps: "transform,opacity" }, 1.2);
  });

  // On one-column screens the text comes after its phone has its own trigger, so both wait for themselves.
  onceVisible(pointsRow.querySelector(".explained-text")!, "top 85%", () => {
    enterText(pointsRow, 0.3)
      .fromTo($("[data-toggle]"), { opacity: 0 }, { opacity: 1, duration: 0.4, clearProps: "opacity" }, 1.2)
      // A nudge toward the other choice shows that it slides.
      .to($("[data-thumb]"), { keyframes: { "--explained-thumb": ["100%", "55%", "100%"] }, duration: 0.7, ease: "sine.inOut", clearProps: "--explained-thumb" }, 1.5);
  });
  onceVisible(pointsBox, "top 75%", () => {
    const rows = $("[data-row]");
    const points = gsap.timeline().add(enterPhone(pointsBox, { rotationY: 35, rotationX: 20, rotation: 12, y: 120 }), 0);
    points.from($("[data-count]"), { textContent: 0, snap: { textContent: 1 }, duration: 0.6, ease: "none" }, 0.5);
    rows.forEach((row, i) => {
      const at = 0.6 + i * 0.1;
      points
        .from(row.querySelector("[data-line]"), { scaleX: 0, duration: 0.5, ease: EASE.soft }, at)
        .set(row.querySelector("[data-lcd-text]"), { opacity: 0, immediateRender: true }, 0)
        .call(() => void countLoss(row.querySelector<HTMLElement>("[data-lcd-text]")!), undefined, at + 0.1)
        .from(row.querySelector("[data-name]"), { opacity: 0, x: -10, duration: 0.4, ease: EASE.soft }, at + 0.25);
    });
    points
      .from($("[data-dot]"), { scale: 0, duration: 0.5, ease: EASE.pop }, 1.3)
      .from($("[data-start]"), { opacity: 0, scale: 0.9, duration: 0.6, ease: EASE.pop, clearProps: "opacity" }, 1.4);
  });
}

/** The two phones drift opposite ways and flatten a little while their row passes. `tilt` matches the resting tilt: 1 is full. */
export function scrubPhones(root: HTMLElement, tilt: number) {
  const drift = (name: string, vars: gsap.TweenVars) => {
    const row = root.querySelector(`[data-explained-row="${name}"]`)!;
    gsap.to(row.querySelector("[data-phone-scroll]"), {
      ...vars,
      ease: "none",
      scrollTrigger: { trigger: row, start: "top 75%", end: "bottom top", scrub: 0.8 },
    });
  };
  drift("question", { rotationY: 8 * tilt, rotationX: -5 * tilt, y: -40 });
  drift("points", { rotationY: -5 * tilt, rotationX: -3 * tilt, y: 30 });
}
