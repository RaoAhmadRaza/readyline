/**
 * The result's intro, once per result in this tab: sentence (0–200 ms), score count-up (150–950 ms), rows 60 ms
 * apart from 400 ms with their bars growing, then the next step. Under 2 s. Any pointerdown, keydown or wheel
 * jumps to the end. Only opacity and transform move. Reduced motion: the final state, no count-up.
 */

const ROWS_START = 400;
const ROW_GAP = 60;
const BAR_MS = 300;
const COUNT_START = 150;
const COUNT_MS = 800;

const seenKey = (sessionId: string) => `rl:result-intro-seen:${sessionId}`;

const hasSeen = (sessionId: string) => {
  try {
    if (window.sessionStorage.getItem(seenKey(sessionId))) return true;
    window.sessionStorage.setItem(seenKey(sessionId), "1");
  } catch {
    // storage blocked: it plays on each visit
  }
  return false;
};

/** Returns a cleanup. `showScore(n)` writes the LCD digits. */
export function playIntro(root: HTMLElement, sessionId: string, score: number, showScore: (n: number) => void) {
  const isReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (isReduced || hasSeen(sessionId)) {
    showScore(score);
    return () => {};
  }

  const animations: Animation[] = [];
  const play = (selector: string | Element | null, keyframes: Keyframe[], delay: number, duration: number, easing = "ease-out") => {
    const element = typeof selector === "string" ? root.querySelector(selector) : selector;
    if (element) animations.push(element.animate(keyframes, { delay, duration, easing, fill: "backwards" }));
  };

  play("[data-intro=sentence]", [{ opacity: 0, transform: "translateY(6px)" }, {}], 0, 200);
  let end = 0;
  root.querySelectorAll("[data-intro=row]").forEach((row, i) => {
    const start = ROWS_START + i * ROW_GAP;
    play(row, [{ opacity: 0, transform: "translateY(8px)" }, {}], start, 200);
    play(row.querySelector("[data-intro=track]"), [{ transform: "scaleX(0)" }, {}], start, BAR_MS);
    play(row.querySelector("[data-intro=fill]"), [{ transform: "scaleX(0)" }, {}], start + BAR_MS, BAR_MS);
    end = start + 2 * BAR_MS;
  });
  play("[data-intro=next]", [{ opacity: 0 }, {}], end, 200);

  let frame = 0;
  const startedAt = performance.now();
  showScore(0);
  const count = (now: number) => {
    const t = Math.min(Math.max((now - startedAt - COUNT_START) / COUNT_MS, 0), 1);
    showScore(Math.round(score * (1 - (1 - t) ** 3)));
    if (t < 1) frame = requestAnimationFrame(count);
  };
  frame = requestAnimationFrame(count);

  const skip = () => {
    animations.forEach((animation) => animation.finish());
    cancelAnimationFrame(frame);
    showScore(score);
    stopListening();
  };
  const events = ["pointerdown", "keydown", "wheel"] as const;
  const stopListening = () => events.forEach((type) => window.removeEventListener(type, skip, true));
  events.forEach((type) => window.addEventListener(type, skip, { capture: true, passive: true }));
  Promise.all(animations.map(({ finished }) => finished)).then(stopListening, stopListening);

  return skip;
}
