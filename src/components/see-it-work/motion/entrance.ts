import { EASE, gsap, SplitText } from "@/lib/motion";
import { pick } from "./setup";

const CONTENT_AT = 1;

/** Plays once, when the title comes into view. `onContent` starts the current step. */
export function playEntrance(root: HTMLElement, onContent: () => void) {
  const title = root.querySelector<HTMLElement>("[data-title]")!;
  const content = pick(root, "[data-panels], [data-labels]");
  const tabs = root.querySelector("[data-tabs]")!;
  const split = SplitText.create(title, { type: "words,chars", mask: "words", wordsClass: "split-word", aria: "auto" });

  return gsap
    .timeline({ scrollTrigger: { trigger: title, start: "top 78%", once: true }, onStart: () => tabs.removeAttribute("data-placed") })
    .from(split.chars, { yPercent: 110, duration: 0.9, ease: EASE.out, stagger: 0.015 }, 0)
    .from(pick(root, "[data-tab-item]"), { opacity: 0, y: 20, scale: 0.9, duration: 0.6, ease: EASE.pop, stagger: 0.05, clearProps: "transform,opacity" }, 0.3)
    .call(() => tabs.setAttribute("data-placed", ""), undefined, 1.2) // the active tab colours itself until the pill takes over
    .from(root.querySelector("[data-tab-hop]"), { scale: 0, duration: 0.4, ease: EASE.pop, clearProps: "transform" }, 1.2)
    .from(root.querySelector("[data-card-intro]"), { opacity: 0, y: 60, rotationX: 10, duration: 1, ease: EASE.out, clearProps: "transform,opacity" }, 0.5)
    .from(root.querySelector("[data-sticker-intro]"), { opacity: 0, y: -60, rotation: -32, scale: 1.3, duration: 0.8, ease: EASE.spring, clearProps: "transform,opacity" }, 0.9)
    .set(content, { opacity: 0, immediateRender: true }, 0)
    .call(
      () => {
        gsap.set(content, { clearProps: "opacity" });
        onContent();
      },
      undefined,
      CONTENT_AT,
    )
    .call(() => split.revert());
}
