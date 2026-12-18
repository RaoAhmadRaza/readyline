import { EASE, gsap, SplitText } from "@/lib/motion";
import { pick } from "../../see-it-work/motion/setup";

type Timeline = gsap.core.Timeline;

const TYPE_SECONDS_PER_CHAR = 0.03;
const MAX_TYPE_SECONDS = 0.7;
const TILT = -35;
const REST = -8; // the sticker's own tilt

/** Characters appear one by one in their final places. The plain text comes back when the timeline ends. */
function type(tl: Timeline, text: HTMLElement, at: number) {
  const split = SplitText.create(text, { type: "words,chars", aria: "none" });
  const amount = Math.min(split.chars.length * TYPE_SECONDS_PER_CHAR, MAX_TYPE_SECONDS);
  tl.from(split.chars, { opacity: 0, duration: 0.01, stagger: { amount } }, at).call(() => split.revert(), undefined, at + amount + 0.1);
}

const draw = (tl: Timeline, targets: gsap.TweenTarget, at: number, vars: gsap.TweenVars = {}) =>
  tl.fromTo(targets, { "--trust-line": 0 }, { "--trust-line": 1, duration: 0.6, ease: EASE.soft, clearProps: "--trust-line", ...vars }, at);

/** Solid almost at once, so the line behind a chip never shows through it. */
const pop = (tl: Timeline, targets: gsap.TweenTarget, at: number, { stagger = 0, ...vars }: gsap.TweenVars = {}) =>
  tl
    .from(targets, { opacity: 0, duration: 0.08, stagger, clearProps: "opacity" }, at)
    .from(targets, { scale: 0.7, duration: 0.45, ease: EASE.pop, stagger, clearProps: "transform", ...vars }, at);

function showHeading(tl: Timeline, root: HTMLElement) {
  const title = SplitText.create(pick(root, "[data-title] > span"), { type: "words,chars", mask: "words", wordsClass: "split-word", aria: "none", ignore: "svg" });
  type(tl, pick(root, "[data-heading] [data-type]")[0], 0);
  tl.from(title.chars, { yPercent: 110, duration: 0.9, ease: EASE.out, stagger: 0.015 }, 0.15)
    .fromTo(pick<SVGElement>(root, "[data-underline-path]"), { drawSVG: "0%" }, { drawSVG: "100%", duration: 0.6, ease: "power2.inOut", clearProps: "strokeDasharray,strokeDashoffset" }, 0.85)
    .call(() => title.revert());
}

/** The rules draw first, then each row is filled in and stamped. */
function showTable(tl: Timeline, root: HTMLElement) {
  const rows = pick(root, "[data-row]");
  draw(tl, [...pick(root, "[data-table]"), ...rows], 0, { stagger: 0.06 });
  rows.forEach((row, i) => {
    const at = 0.35 + i * 0.18;
    tl.from(row.querySelector("[data-label]"), { opacity: 0, duration: 0.25 }, at);
    type(tl, row.querySelector("[data-type]")!, at + 0.05);
    tl.from(row.querySelector("[data-stamp]"), { opacity: 0, duration: 0.1 }, at + 0.75).from(
      row.querySelector("[data-stamp]"),
      { scale: 1.6, rotation: -12, duration: 0.4, ease: "back.out(2.5)", clearProps: "transform" },
      at + 0.75,
    );
  });
}

function showLifecycle(tl: Timeline, root: HTMLElement) {
  const publish = (isPublished: boolean) => () => void root.toggleAttribute("data-unpublished", !isPublished);
  publish(false)();
  draw(tl, pick(root, ".trust-stage"), 0, { duration: 0.2, stagger: 0.08, ease: "none" });
  pop(tl, pick(root, "[data-chip]"), 0, { stagger: 0.08 });
  tl.call(publish(true), undefined, 0.85).from(pick(root, "[data-caption]"), { opacity: 0, duration: 0.4 }, 0.6);
  pop(tl, pick(root, "[data-cta]"), 0.75, { transformOrigin: "left center" });
}

/** The log prints oldest first: every new entry lands on top and pushes the older ones down. */
function printEntries(tl: Timeline, root: HTMLElement, start: number) {
  const entries = pick(root, "[data-entry]");
  const lift = (newest: number) => entries[0].offsetTop - entries[newest].offsetTop;

  entries.toReversed().forEach((entry, step) => {
    const newest = entries.length - 1 - step;
    const at = start + step * 0.34;
    const slide = { y: lift(newest), duration: 0.45, ease: EASE.soft };
    tl.fromTo(entry, { opacity: 0, y: lift(newest) - 28 }, { opacity: 1, ...slide }, at);
    if (step > 0) tl.to(entries.slice(newest + 1), slide, at);
    tl.fromTo(entry.querySelector("[data-date]"), { opacity: 0 }, { keyframes: { opacity: [0, 1, 0.2, 1, 0.3, 1] }, duration: 0.4, ease: "none" }, at + 0.05);
  });
  tl.set(entries, { clearProps: "transform,opacity" });
}

function showCard(tl: Timeline, root: HTMLElement) {
  tl.from(pick(root, "[data-card]"), { opacity: 0, duration: 0.3 }, 0)
    .from(pick(root, "[data-card]"), { y: 60, rotation: 2, duration: 0.9, ease: EASE.out, clearProps: "transform" }, 0)
    .from(pick(root, "[data-card-title]"), { opacity: 0, duration: 0.4 }, 0.4);
  pop(tl, pick(root, "[data-public]"), 0.5);
  tl.from(pick(root, "[data-slap]"), { opacity: 0, duration: 0.15 }, 0.9).from(
    pick(root, "[data-slap]"),
    { y: -60, rotation: TILT - REST, scale: 1.3, duration: 1, ease: EASE.spring, clearProps: "transform" },
    0.9,
  );
  draw(tl, pick(root, "[data-all]"), 1.3);
  printEntries(tl, root, 0.6);
}

function showReleases(tl: Timeline, root: HTMLElement) {
  type(tl, pick(root, "[data-releases] [data-type]")[0], 0);
  draw(tl, pick(root, "[data-line]"), 0.2, { duration: 0.8, ease: "none" });
  pop(tl, pick(root, "[data-release]"), 0.25, { stagger: 0.22 });
  tl.fromTo(pick<SVGElement>(root, "[data-check]"), { drawSVG: "0%" }, { drawSVG: "100%", duration: 0.35, ease: "power2.out", stagger: 0.22, clearProps: "strokeDasharray,strokeDashoffset" }, 0.55).from(
    pick(root, "[data-dot]"),
    { scale: 0, duration: 0.5, ease: EASE.pop, clearProps: "transform" },
    0.95,
  );
}

const PARTS = [
  { at: "[data-heading]", start: 0.72, show: showHeading },
  { at: "[data-table]", start: 0.8, show: showTable },
  { at: "[data-lifecycle]", start: 0.88, show: showLifecycle },
  { at: "[data-card]", start: 0.68, show: showCard },
  { at: "[data-releases]", start: 0.9, show: showReleases },
];

/** Each part plays once, when its top passes `start` of the window height. Returns the clean-up. */
export function playEntrance(root: HTMLElement) {
  const timelines = PARTS.flatMap(({ at, show, start }) => {
    const trigger = root.querySelector(at)!;
    // Reloaded or linked to mid-page: already in view, so hiding it to reveal it again would flash.
    if (trigger.getBoundingClientRect().top < window.innerHeight * start) return [];
    const tl = gsap.timeline({ scrollTrigger: { trigger, start: `top ${start * 100}%`, once: true } });
    show(tl, root);
    return [tl];
  });

  // Anyone who starts using the section gets its finished state at once. Not on pointerdown: a thumb that scrolls sends that too.
  const finish = () =>
    timelines.forEach((tl) => {
      tl.scrollTrigger?.kill();
      tl.progress(1);
    });
  const listeners = new AbortController();
  ["click", "focusin"].forEach((name) => root.addEventListener(name, finish, { signal: listeners.signal, capture: true, once: true }));
  return () => {
    listeners.abort();
    root.removeAttribute("data-unpublished");
  };
}
