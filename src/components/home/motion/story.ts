import { EASE, gsap, ScrollTrigger } from "@/lib/motion";
import { pick } from "../../see-it-work/motion/setup";
import { wake } from "./wake";

/** All in shares of the scroll: card n leaves at START + n * STAGGER and lands FLIGHT later. */
const START = 0.06;
const STAGGER = 0.06;
const FLIGHT = 0.64;
const LANDED_AT = 0.94; // the fifth card
const STICKER_AT = 0.85;
const LEAN = [-3, 2, 3, -2, 3]; // degrees, halfway through the flight
const WIDE = 1280;

const centreOf = (el: HTMLElement) => ({ x: el.offsetLeft + el.offsetWidth / 2, y: el.offsetTop + el.offsetHeight / 2 });

/** Where a card sits in the phone. Uses layout offsets, which transforms and scrolling do not change. */
function phonePose(cell: HTMLElement, slot: HTMLElement) {
  const phone = slot.offsetParent as HTMLElement;
  const [from, to] = [centreOf(cell), centreOf(slot)];
  const scale = slot.offsetHeight / cell.offsetHeight;
  return { x: phone.offsetLeft + to.x - from.x, y: phone.offsetTop + to.y - from.y, scale, stretch: slot.offsetWidth / (cell.offsetWidth * scale) };
}

/** Desktop: the section stays put while a phone's home screen opens up into the bento. */
export function createStory(root: HTMLElement) {
  const stage = root.querySelector<HTMLElement>("[data-stage]")!;
  const phone = root.querySelector<HTMLElement>("[data-phone]")!;
  const cells = pick(root, "[data-cell]");

  const story = gsap.timeline({
    scrollTrigger: {
      trigger: stage,
      pin: true,
      start: "top top",
      end: () => `+=${window.innerHeight * (window.innerWidth < WIDE ? 0.6 : 0.8)}`,
      scrub: 0.8,
      anticipatePin: 1,
      invalidateOnRefresh: true,
    },
    onUpdate: () => {
      const progress = story.progress();
      root.toggleAttribute("data-flying", progress > 0 && progress < 1);
      root.toggleAttribute("data-settled", progress >= LANDED_AT);
      root.toggleAttribute("data-stuck", progress >= STICKER_AT);
      cells.forEach((cell, i) => progress >= START + i * STAGGER + FLIGHT && wake(cell));
    },
  });

  story.to(phone, { opacity: 0, scale: 1.4, duration: 0.42, ease: "power1.in" }, START);
  cells.forEach((cell, i) => {
    const slot = phone.querySelector<HTMLElement>(`[data-slot="${cell.dataset.cell}"]`)!;
    const pose = () => phonePose(cell, slot);
    const at = START + i * STAGGER;
    story
      .fromTo(cell, { x: () => pose().x, y: () => pose().y, scale: () => pose().scale }, { x: 0, y: 0, scale: 1, duration: FLIGHT, ease: "power2.inOut" }, at)
      .fromTo(cell.querySelector("[data-fill]"), { scaleX: () => pose().stretch }, { scaleX: 1, duration: FLIGHT, ease: "power2.inOut" }, at)
      .to(cell, { rotation: LEAN[i], duration: FLIGHT / 2, ease: "sine.inOut" }, at)
      .to(cell, { rotation: 0, duration: FLIGHT / 2, ease: "sine.inOut" }, at + FLIGHT / 2);
  });
  story.set({}, {}, 1); // the last share is rest
  return story;
}

/** Tablets and phones: the cards rise into place, each when it comes into view. */
export function riseCards(root: HTMLElement) {
  const cells = pick(root, "[data-cell]");
  gsap.set(cells, { opacity: 0, y: 40 });
  ScrollTrigger.batch(cells, {
    start: "top 85%",
    once: true,
    onEnter: (batch) => {
      gsap.to(batch, { opacity: 1, y: 0, duration: 0.8, ease: EASE.out, stagger: 0.08, clearProps: "transform,opacity" });
      (batch as HTMLElement[]).forEach((cell, i) =>
        gsap.delayedCall(0.3 + i * 0.08, () => wake(cell)),
      );
    },
  });
}
