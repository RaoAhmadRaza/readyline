import { EASE, gsap, SplitText } from "@/lib/motion";
import { countLcd, writeLcd } from "../lcdMotion";
import { selectAnswer, typeLines } from "./cards";

type Group = { motion: gsap.core.Timeline; root: Element | null };

/**
 * The first-load sequence. Each part is its own delayed timeline, so a click can finish just
 * the part it landed on.
 */
export function playIntro(root: HTMLElement, score: string, onDone: () => void) {
  const $ = gsap.utils.selector(root);
  const groups: Group[] = [];
  let finished = 0;

  const group = (at: number, name: string) => {
    const motion = gsap.timeline({
      delay: at,
      onComplete: () => {
        finished += 1;
        if (finished === groups.length) done();
      },
    });
    groups.push({ motion, root: root.querySelector(`[data-group="${name}"]`) });
    return motion;
  };

  // From here on GSAP owns the starting states, set in the same frame, so nothing flashes.
  root.removeAttribute("data-pending");

  group(0, "clouds").from($("[data-cloud]"), { opacity: 0, y: 24, duration: 1.4, ease: EASE.soft, delay: (i) => (i < 3 ? 0.15 : 0), clearProps: "transform,opacity" });

  group(0.1, "nav").from($("[data-nav-item]"), { opacity: 0, y: -16, duration: 0.8, ease: EASE.out, stagger: 0.06, clearProps: "transform,opacity" });

  // On phones CSS has already brought in the headline, label and tiles (see [data-early] in hero.css).
  const isPhone = window.matchMedia("(max-width: 767px)").matches;
  if (!isPhone) revealText();

  function revealText() {
    const split = SplitText.create($("[data-split]"), { type: "words,chars", mask: "words", wordsClass: "split-word", aria: "none" });
    group(0.2, "headline")
      .from(split.chars, { yPercent: 110, rotation: 8, duration: 0.9, ease: EASE.out, stagger: 0.018 })
      .call(() => split.revert());
    group(1, "picker").from($("[data-label]"), { opacity: 0, y: 14, duration: 0.6, ease: EASE.soft });
    group(1.1, "picker").from($("[data-tile]"), { opacity: 0, y: 32, scale: 0.96, duration: 0.7, ease: EASE.pop, stagger: 0.08, clearProps: "transform,opacity" });
  }

  group(0.95, "headline")
    .fromTo($("[data-scribble-path]"), { drawSVG: "0%" }, { drawSVG: "100%", duration: 0.9, ease: "power2.inOut" })
    .set($("[data-scribble-path]"), { clearProps: "strokeDasharray,strokeDashoffset" })
    .fromTo($("[data-scribble]"), { scale: 1.04 }, { scale: 1, duration: 0.3, ease: EASE.pop, immediateRender: false });

  // The ring and badge are CSS transitions on :checked, held back until this attribute goes.
  root.setAttribute("data-ring-off", "");
  group(1.45, "picker").call(() => root.removeAttribute("data-ring-off")).to({}, { duration: 0.5 });

  group(1.4, "cta").from($("[data-cta]"), { opacity: 0, scale: 0.88, duration: 0.7, ease: EASE.pop });
  group(1.6, "cta").from($("[data-sticker]"), { opacity: 0, y: -60, rotation: -35, duration: 0.8, ease: EASE.spring });
  // In px: GSAP measures "em" with a 100em box, and that moment of extra height throws off the scroll position.
  group(1.7, "cta").from($("[data-trust]"), { opacity: 0, letterSpacing: (_, el) => parseFloat(getComputedStyle(el).fontSize) * 0.2, duration: 0.8, ease: EASE.soft, clearProps: "letterSpacing,opacity" });

  const fan = group(1.5, "fan");
  const dealt = (names: string[], at: number) =>
    names.forEach((name) => {
      const slot = root.querySelector<HTMLElement>(`[data-slot="${name}"]`)!;
      const style = getComputedStyle(slot);
      const toSwitch = -Number.parseFloat(style.getPropertyValue("--x")) / Number.parseFloat(style.getPropertyValue("--s"));
      fan.from(slot.querySelector("[data-card]"), { opacity: 0, x: toSwitch, rotation: 0, scale: 0.82, duration: 1, ease: EASE.out, clearProps: "transform,opacity" }, at);
    });
  fan.from($('[data-slot="switch"] [data-card]'), { opacity: 0, y: 80, duration: 1, ease: EASE.pop, clearProps: "transform,opacity" }, 0);
  dealt(["code", "reviews"], 0.07);
  dealt(["question", "timer"], 0.14);

  const lcd = root.querySelector("[data-lcd]")!;
  const scoreCount = group(2.1, "fan")
    .fromTo($("[data-lcd-ink]"), { opacity: 1 }, { keyframes: { opacity: [1, 0.2, 1, 0.2, 1, 0.2, 1] }, duration: 0.25, ease: "none" })
    .add(countLcd(lcd, score, 0));
  group(2.25, "fan").fromTo($('[data-lamp="notyet"]'), { opacity: 0 }, { keyframes: { opacity: [0, 1, 0.3, 1] }, duration: 0.35, ease: "none" });
  group(2.2, "fan")
    .set($("[data-caret]"), { opacity: 0, immediateRender: true })
    .add(typeLines($("[data-code-line]"), 1.3))
    .set($("[data-caret]"), { clearProps: "opacity" });
  group(2.3, "fan").add(selectAnswer(root, true));

  const stats = group(2.4, "stats");
  stats.from($("[data-divider]"), { scaleY: 0, duration: 0.6, ease: EASE.out, stagger: 0.1 }, 0);
  stats.from($(".stat-label"), { opacity: 0, duration: 0.5, stagger: 0.1 }, 0);
  const timings: Record<string, [at: number, duration: number]> = { "400": [0, 1.2], "4": [0.15, 0.6], "12": [0.7, 0.8] };
  $("[data-stat]").forEach((stat) => {
    const digits = gsap.utils.toArray<HTMLElement>(stat.children);
    const timing = timings[stat.dataset.stat!];
    if (!timing) {
      stats.from(digits, { opacity: 0, scale: 0.4, duration: 0.5, ease: EASE.pop, stagger: 0.15 }, 0.4);
      return;
    }
    stats.from(stat, { opacity: 0, duration: 0.2 }, timing[0]);
    stats.from(digits[0], { textContent: 0, snap: { textContent: 1 }, duration: timing[1], ease: EASE.soft }, timing[0]);
  });

  const finish = (motions: Group[]) => motions.forEach(({ motion }) => motion.progress(1));
  const finishAll = () => finish(groups);
  const finishTouched = (event: Event) => {
    const touched = groups.filter((item) => item.root?.contains(event.target as Node));
    finish(touched.length > 0 ? touched : groups);
  };
  const skipEvents = ["wheel", "touchmove", "keydown", "scroll"] as const;
  const stopListening = () => {
    skipEvents.forEach((name) => window.removeEventListener(name, finishAll));
    window.removeEventListener("pointerdown", finishTouched, true);
  };
  skipEvents.forEach((name) => window.addEventListener(name, finishAll, { passive: true }));
  window.addEventListener("pointerdown", finishTouched, true);

  function done() {
    stopListening();
    root.setAttribute("data-intro-done", "");
    onDone();
  }

  /** GSAP reverts styles by itself, but not text it has written, so put that back by hand. */
  const stop = (currentScore: string) => {
    stopListening();
    root.removeAttribute("data-ring-off");
    root.removeAttribute("data-intro-done");
    writeLcd(lcd, currentScore);
    $("[data-token]").forEach((token) => {
      token.textContent = token.dataset.token!;
    });
    $("[data-stat]").forEach((stat) => {
      if (stat.dataset.stat !== "pop") stat.children[0].textContent = stat.dataset.stat!;
    });
  };

  return { stop, finishScore: () => void scoreCount.progress(1) };
}
