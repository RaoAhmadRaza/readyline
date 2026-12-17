import { countMet, exampleMet } from "@/data/rules";
import { EASE, gsap, SplitText } from "@/lib/motion";
import { pick } from "../../see-it-work/motion/setup";
import { find, shake } from "./badge";
import { slapSticker } from "./story";

const START = "top 75%";
const FULL_SWING = 45; // degrees from NOT YET to where the example rests

/** Phones, tablets and short windows: each part plays once as it comes into view, with the rules already judged. */
export function playEntrance(root: HTMLElement) {
  // Reloaded or linked to mid-page: already in view, so hiding it to reveal it again would flash.
  if (root.getBoundingClientRect().top < window.innerHeight * 0.7) return;

  const enter = (trigger: Element) => gsap.timeline({ scrollTrigger: { trigger, start: START, once: true } });
  const title = SplitText.create(find(root, "title"), { type: "words,chars", mask: "words", wordsClass: "split-word", aria: "auto" });
  const failed = root.querySelector('[data-rule][data-met="false"]')!;
  const lever = find(root, "lever-offset");

  enter(find(root, "eyebrow"))
    .from(find(root, "eyebrow"), { opacity: 0, y: 12, duration: 0.5, ease: EASE.soft })
    .from(title.chars, { yPercent: 110, duration: 0.9, ease: EASE.out, stagger: 0.018 }, 0.1)
    .call(() => title.revert());

  enter(find(root, "counter"))
    .from(find(root, "counter"), { opacity: 0, duration: 0.4 })
    .from(find(root, "switch-rise"), { opacity: 0, y: 60, duration: 0.8, ease: EASE.out }, 0)
    .fromTo(find(root, "digit"), { "--rules-digit": 0 }, { "--rules-digit": countMet(exampleMet), duration: 1.3, ease: "power2.inOut" }, 0.4)
    .fromTo(lever, { rotation: -FULL_SWING }, { rotation: -FULL_SWING / 3, duration: 0.5, ease: "power2.inOut" }, 0.4)
    .to(lever, { rotation: -FULL_SWING / 3 - 6, duration: 0.15, ease: "power2.out" })
    .to(lever, { rotation: 0, duration: 0.9, ease: EASE.spring });

  const list = enter(root.querySelector("ol")!);
  list.from(pick(root, "[data-rule]"), { opacity: 0, y: 24, duration: 0.6, ease: EASE.soft, stagger: 0.12 });
  shake(list, failed, 1, 0.4);
  slapSticker(list, root, 0.9, 0.8);
}
