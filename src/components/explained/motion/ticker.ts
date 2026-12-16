import { gsap, ScrollTrigger } from "@/lib/motion";

const SPEED = 60; // px per second
const MAX_BOOST = 4;
const HOVER_RATE = 0.25;
const MAX_SKEW = 4;

/** Endless strip. Scrolling drives its speed and direction; hovering slows it. Created paused. */
export function createTicker(root: HTMLElement) {
  const { clamp } = gsap.utils;
  const ticker = root.querySelector<HTMLElement>("[data-ticker]")!;
  const strip = root.querySelector<HTMLElement>("[data-ticker-strip]")!;
  const track = root.querySelector<HTMLElement>("[data-ticker-track]")!;
  const copies = track.children.length;

  const loop = gsap.to(track, {
    xPercent: -100 / copies,
    duration: track.offsetWidth / copies / SPEED,
    ease: "none",
    repeat: -1,
    paused: true,
  });
  loop.totalTime(loop.duration() * 1000); // a long way in, so it can also run backwards

  let direction = 1;
  let hoverRate = 1;
  const skewTo = gsap.quickTo(strip, "skewX", { duration: 0.4, ease: "power3" });
  const settle = () => {
    gsap.to(loop, { timeScale: direction * hoverRate, duration: 0.8, ease: "power2.out", overwrite: true });
    skewTo(0);
  };
  const settleSoon = gsap.delayedCall(0.12, settle).pause();

  ScrollTrigger.create({
    trigger: ticker,
    start: "top bottom",
    end: "bottom top",
    onUpdate: (self) => {
      const velocity = self.getVelocity();
      direction = self.direction;
      const boost = clamp(1, MAX_BOOST, 1 + Math.abs(velocity) / 600);
      gsap.to(loop, { timeScale: direction * boost, duration: 0.15, ease: "none", overwrite: true });
      skewTo(clamp(-MAX_SKEW, MAX_SKEW, velocity / -400));
      settleSoon.restart(true);
    },
  });

  const setHover = (rate: number) => () => {
    hoverRate = rate;
    settle();
  };
  const slow = setHover(HOVER_RATE);
  const resume = setHover(1);
  ticker.addEventListener("pointerenter", slow);
  ticker.addEventListener("pointerleave", resume);

  gsap.from(strip, {
    xPercent: -8,
    opacity: 0,
    duration: 1,
    ease: "power3.out",
    scrollTrigger: { trigger: ticker, start: "top 97%", once: true },
  });

  return {
    loop,
    stop: () => {
      ticker.removeEventListener("pointerenter", slow);
      ticker.removeEventListener("pointerleave", resume);
    },
  };
}
