import { EASE, gsap, SplitText } from "@/lib/motion";
import { typeCode, typeLine } from "./typing";

const EDITOR_AT = 0.2;
const CODE_AT = 0.7;

/** The first reveal, built paused. It hides its targets as soon as it is built. */
export function createEntrance(root: HTMLElement) {
  const $ = gsap.utils.selector(root);
  const one = (selector: string) => root.querySelector<HTMLElement>(selector)!;
  const entrance = gsap.timeline({ paused: true });

  const eyebrowCaret = one("[data-eyebrow-caret]");
  entrance
    .add(typeLine(one("[data-eyebrow]"), eyebrowCaret, 0.6), 0)
    .call(() => eyebrowCaret.setAttribute("data-blink", ""), undefined, 0.6)
    .set(eyebrowCaret, { opacity: 0 }, 1.5);

  const title = SplitText.create($("[data-split]"), { type: "words,chars", mask: "words", wordsClass: "split-word", aria: "none" });
  entrance
    .from(title.chars, { yPercent: 110, duration: 0.9, ease: EASE.out, stagger: 0.018 }, 0.15)
    .call(() => title.revert());

  const body = SplitText.create($("[data-copy]"), { type: "words", aria: "none" });
  entrance
    .from(body.words, { opacity: 0, y: 14, duration: 0.6, ease: EASE.soft, stagger: 0.015 }, 0.55)
    .call(() => body.revert());

  entrance.from($("[data-tab]"), { opacity: 0, scale: 0.8, duration: 0.5, ease: EASE.pop, stagger: 0.08, clearProps: "opacity,transform" }, 0.75);

  // The window opens: its top bar first, then the code area drops down out of it.
  const editor = one("[data-editor]");
  const bar = one("[data-bar]");
  entrance
    .from(editor, { opacity: 0, duration: 0.3, ease: EASE.soft, clearProps: "opacity" }, EDITOR_AT)
    .fromTo(
      editor,
      { clipPath: () => `inset(0px 0px ${editor.offsetHeight - bar.offsetHeight}px 0px round 24px)` },
      { clipPath: "inset(0px 0px 0px 0px round 24px)", duration: 0.6, ease: EASE.out, clearProps: "clipPath" },
      EDITOR_AT + 0.3,
    )
    .add(typeCode(one("[data-editor]"), 1), CODE_AT)
    .addLabel("typed");

  entrance.from(one("[data-sticker]"), { opacity: 0, y: -70, rotation: -45, scale: 1.3, duration: 0.9, ease: EASE.spring, clearProps: "opacity" }, 0.4);

  entrance
    .from(one("[data-drawer]"), { autoAlpha: 0, duration: 0.01, clearProps: "opacity,visibility" }, "typed") // no shadow before it arrives
    .from(one("[data-drawer]"), { yPercent: -100, duration: 0.7, ease: EASE.out, clearProps: "transform" }, "typed")
    .from($("[data-option]"), { opacity: 0, y: 14, duration: 0.5, ease: EASE.soft, stagger: 0.07, clearProps: "opacity,transform" }, "typed+=0.2");

  return entrance;
}
