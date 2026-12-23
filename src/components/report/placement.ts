// Where the dialog opens: beside the question card when a wide screen has room, otherwise centred (CSS makes it a sheet on phones).

export type Place = { side: "center" } | { side: "left" | "right"; left: number; top: number };

const WIDTH = 560;
const GAP = 32;
const EDGE = 24;
const BESIDE_FROM = 1280;
/** The least height worth opening beside a card that can't scroll up any further. */
const MIN_HEIGHT = 640;

export function sideOf(card: { left: number; right: number }, viewport: number): Place["side"] {
  const needed = WIDTH + GAP + EDGE;
  if (viewport < BESIDE_FROM) return "center";
  if (viewport - card.right >= needed) return "right";
  return card.left >= needed ? "left" : "center";
}

const cardOf = (trigger: HTMLElement) => trigger.closest<HTMLElement>(".qc-card");
const viewportWidth = () => document.documentElement.clientWidth;

/** Before opening beside a card: its top goes just under the sticky header, at once. */
export function bringCardUp(trigger: HTMLElement) {
  const card = cardOf(trigger);
  if (!card || sideOf(card.getBoundingClientRect(), viewportWidth()) === "center") return;
  const headers = [...document.querySelectorAll("header")].filter((header) => ["sticky", "fixed"].includes(getComputedStyle(header).position));
  const covered = Math.max(0, ...headers.map((header) => header.getBoundingClientRect().height));
  window.scrollBy({ top: card.getBoundingClientRect().top - covered - EDGE, behavior: "instant" });
}

export function placeFor(trigger: HTMLElement): Place {
  const card = cardOf(trigger)?.getBoundingClientRect();
  const side = card ? sideOf(card, viewportWidth()) : "center";
  if (!card || side === "center") return { side: "center" };
  const lowest = Math.max(EDGE, window.innerHeight - EDGE - MIN_HEIGHT);
  return {
    side,
    left: side === "right" ? card.right + GAP : card.left - GAP - WIDTH,
    top: Math.min(Math.max(card.top, EDGE), lowest),
  };
}
