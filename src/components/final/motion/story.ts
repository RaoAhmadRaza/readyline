import { EASE, gsap, SplitText } from "@/lib/motion";
import { writeLcd } from "../../hero/lcdMotion";
import { switchConfig } from "../../hero/switch.config";
import { find } from "../../rules/motion/badge";
import { burst } from "../../see-it-work/motion/enter";
import { pick } from "../../see-it-work/motion/setup";
import { END_SCORE, isReadyAt, leverGapAt, scoreAt, TOTAL } from "../final.logic";

const SCRUB_SECONDS = 0.7;
const FINISH_SECONDS = 0.4;
const REWIND_SPEED = 2;
const FULL_SWING = switchConfig.leverAngle.ready - switchConfig.leverAngle.notYet;
const BLINK = { opacity: [1, 0.2, 1, 0.2, 1] };
const PULSE = { scale: [1, 2, 1] };

/** The moment the switch flips. It plays by itself and runs backwards when the visitor scrolls back. */
function createClick(root: HTMLElement, pose: { kick: number }, drawLever: () => void) {
  const slap = find(root, "slap");
  return gsap
    .timeline({ paused: true })
    .to(pose, { keyframes: { kick: [0, 6, -2, 0] }, duration: 0.35, ease: "power1.out", onUpdate: drawLever }, 0)
    .fromTo(find(root, "thunk"), { y: 0 }, { keyframes: { y: [0, 2, 0] }, duration: 0.18, ease: "none" }, 0.04)
    .fromTo(find(root, "lamp='notyet'"), { opacity: 1 }, { keyframes: { opacity: [1, 0.1, 0.8, 0.1, 0.5, 0] }, duration: 0.3, ease: "none" }, 0)
    .fromTo(find(root, "lamp='ready'"), { opacity: 0 }, { keyframes: { opacity: [0, 1, 0.25, 1] }, duration: 0.35, ease: "none" }, 0.15)
    .fromTo(slap, { opacity: 0 }, { opacity: 1, duration: 0.1 }, 0.25)
    .fromTo(slap, { y: -60, rotation: 24, scale: 1.3 }, { y: 0, rotation: 0, scale: 1, duration: 0.8, ease: EASE.spring }, 0.25);
}

/** The switch arrives as section 5 left it, and scrolling takes it to READY. `onFlip` runs whenever it passes the click. */
export function createStory(root: HTMLElement, onFlip: () => void) {
  const ink = find(root, "lcd-ink");
  const lever = find(root, "lever-offset");
  const pose = { kick: 0 };
  let progress = 0;
  let score = END_SCORE;
  let isReady = true;
  let isBuilt = false; // until then, states are set without their effects

  const drawLever = () => void gsap.set(lever, { rotation: pose.kick - leverGapAt(progress, FULL_SWING) });
  const drawScore = () => {
    if (scoreAt(progress) === score) return;
    score = scoreAt(progress);
    writeLcd(root, `${score}/${TOTAL}`);
    if (isBuilt) ink.animate(BLINK, 160);
  };
  const click = createClick(root, pose, drawLever);
  const flip = () => {
    if (isReadyAt(progress) === isReady) return;
    isReady = !isReady;
    root.toggleAttribute("data-waiting", !isReady); // the colours, the float and the toy follow this in CSS
    if (!isBuilt) click.progress(isReady ? 1 : 0);
    else if (isReady) {
      click.timeScale(1).play();
      burst(root);
    } else click.timeScale(REWIND_SPEED).reverse();
    onFlip();
  };
  const draw = () => {
    drawLever();
    drawScore();
    flip();
  };

  const { chars } = SplitText.create(pick(root, "[data-split]"), { type: "words,chars", mask: "words", wordsClass: "split-word", aria: "none" });
  const strokes = pick(root, "[data-stroke]");
  let hasPulsed = false;

  const tl = gsap.timeline({
    defaults: { ease: "none" },
    scrollTrigger: { trigger: root, start: "top 85%", endTrigger: find(root, "switch"), end: "clamp(center center)", scrub: SCRUB_SECONDS },
    onUpdate: () => {
      if (!isBuilt) return;
      progress = tl.progress();
      draw();
      if (progress < 1 || hasPulsed) return;
      hasPulsed = true;
      pick(root, "[data-dot]").forEach((dot) => dot.animate(PULSE, 500));
    },
  });
  tl.from(chars, { yPercent: 110, duration: 0.14, ease: EASE.soft, stagger: { amount: 0.11 } }, 0.1);
  strokes.forEach((stroke, i) => {
    const at = 0.8 + i * 0.075;
    tl.fromTo(stroke, { opacity: 0 }, { opacity: 1, duration: 0.001 }, at) // a round cap would show as a dot
      .fromTo(stroke, { drawSVG: "0%" }, { drawSVG: "100%", duration: 0.075, ease: "power1.inOut" }, at);
  });
  tl.from(pick(root, "[data-rise]"), { opacity: 0, y: 30, duration: 0.07, ease: EASE.soft, stagger: 0.03 }, 0.85)
    .from(find(root, "trust"), { opacity: 0, duration: 0.05 }, 0.95)
    .set({}, {}, 1);

  // Start where the page already is: after a reload or a rebuild at the bottom, nothing rewinds or sparks.
  const trigger = tl.scrollTrigger!;
  trigger.refresh();
  progress = trigger.progress;
  hasPulsed = progress === 1;
  tl.progress(progress);
  click.progress(isReady ? 1 : 0);
  draw();
  isBuilt = true;

  return {
    /** Goes to the end and stays there: from now on scrolling leaves the section alone. */
    finish() {
      tl.scrollTrigger?.kill(false, true);
      gsap.to(tl, { progress: 1, duration: FINISH_SECONDS, ease: "none", overwrite: true });
    },
    /** GSAP takes back its styles by itself, but not the digits and the attribute. */
    stop() {
      writeLcd(root, `${END_SCORE}/${TOTAL}`);
      root.removeAttribute("data-waiting");
    },
  };
}

export type Story = ReturnType<typeof createStory>;
