import { Draggable, gsap, prefersReducedMotion } from "@/lib/motion";
import { pick } from "../../see-it-work/motion/setup";
import { nearest, restingIndex, snapPoints } from "../shop.logic";

/** `last` is 0 when every card fits. */
export type Place = { index: number; last: number };

const STEP = { duration: 0.6, ease: "power3.out" };
const THROW_SECONDS = { min: 0.2, max: 0.9 };
const ECHO_MS = 300;

/**
 * A draggable row that rests on card starts. The track keeps its position in `x`, so nothing here scrolls.
 * Below a pixel of overflow the row counts as fitting.
 */
export function createCarousel(viewport: HTMLElement, onPlace: (place: Place) => void) {
  const track = viewport.querySelector<HTMLElement>("[data-track]")!;
  const thumb = viewport.parentElement!.querySelector<HTMLElement>("[data-thumb]")!;
  let points = [0];
  let place: Place = { index: 0, last: 0 };
  let pressedAt = 0; // index of the stop where the drag began
  let releasedAt = 0;

  const x = () => Number(gsap.getProperty(track, "x"));
  const shownCells = () => pick(track, "[data-cell]").filter(({ offsetWidth }) => offsetWidth > 0);

  const report = () => {
    const end = points[points.length - 1];
    const size = viewport.clientWidth / track.offsetWidth;
    const progress = end ? gsap.utils.clamp(0, 1, x() / end) : 0;
    gsap.set(thumb, { width: `${size * 100}%`, xPercent: progress * (1 / size - 1) * 100 });
    const next = { index: nearest(points, x()), last: points.length - 1 };
    if (next.index === place.index && next.last === place.last) return;
    place = next;
    onPlace(next);
  };

  const goTo = (index: number) => {
    const target = points[gsap.utils.clamp(0, points.length - 1, index)];
    if (target === x()) return;
    gsap.to(track, { x: target, ...STEP, duration: prefersReducedMotion() ? 0 : STEP.duration, overwrite: true, onUpdate: report, onComplete: () => void drag.update() });
  };

  const settle = () => {
    if (prefersReducedMotion()) goTo(restingIndex(points, { from: pressedAt, x: x(), landing: x() }));
  };

  const [drag] = Draggable.create(track, {
    type: "x",
    inertia: !prefersReducedMotion(),
    edgeResistance: 0.8,
    // Buttons and links can start a drag, a click still works. Typing fields are left alone.
    dragClickables: false,
    clickableTest: (target) => target.matches("input:not([type=radio])"),
    allowContextMenu: true,
    minimumMovement: 6,
    zIndexBoost: false, // otherwise a dragged row covers the nav
    throwResistance: 800,
    minDuration: THROW_SECONDS.min,
    maxDuration: THROW_SECONDS.max,
    snap: { x: (value: number) => points[restingIndex(points, { from: pressedAt, x: x(), landing: value })] },
    onPress: () => {
      pressedAt = nearest(points, x());
    },
    onRelease: () => {
      releasedAt = performance.now();
    },
    onDrag: report,
    onThrowUpdate: report,
    onThrowComplete: report,
    onDragEnd: settle,
  });

  /** Re-reads the layout. Pass "start" after the set of cards changes. */
  const measure = (position: "keep" | "start" = "keep") => {
    const index = position === "start" ? 0 : place.index;
    const overflow = track.offsetWidth - viewport.clientWidth;
    const cells = shownCells();
    points = snapPoints(cells.map(({ offsetLeft }) => offsetLeft - cells[0].offsetLeft), overflow > 1 ? overflow : 0);
    gsap.killTweensOf(track, "x");
    gsap.set(track, { x: points[Math.min(index, points.length - 1)] });
    drag.applyBounds({ minX: points[points.length - 1], maxX: 0 });
    if (points.length > 1) drag.enable();
    else drag.disable();
    report();
  };

  // After a tap Draggable also sends a click of its own, and on a slow phone the real one follows: one tap would count twice.
  const listeners = new AbortController();
  const dropEcho = (event: Event) => {
    if (!event.isTrusted && performance.now() - releasedAt < ECHO_MS) event.stopImmediatePropagation();
  };
  viewport.addEventListener("click", dropEcho, { capture: true, signal: listeners.signal });

  const observer = new ResizeObserver(() => measure());
  observer.observe(viewport);
  observer.observe(track);

  return {
    measure,
    step: (by: number) => goTo(place.index + by),
    /** Brings the card that received keyboard focus into view. */
    reveal: (target: Element) => goTo(shownCells().findIndex((cell) => cell.contains(target))),
    destroy: () => {
      listeners.abort();
      observer.disconnect();
      drag.kill();
      gsap.killTweensOf(track);
      gsap.set([track, thumb], { clearProps: "all" });
    },
  };
}
