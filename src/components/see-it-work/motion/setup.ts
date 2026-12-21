import { Flip } from "gsap/Flip";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import { gsap, MOTION_OK } from "@/lib/motion";

gsap.registerPlugin(Flip, ScrollToPlugin);

/** "pin" scrolls through the steps on desktop; "autoplay" plays them by timer on every screen. */
const DESKTOP_MODE: "pin" | "autoplay" = "pin";

/** Short windows cannot hold the whole card, so they autoplay instead of pinning. */
export const PIN_QUERY =
  (DESKTOP_MODE as string) === "pin"
    ? `${MOTION_OK} and (min-width: 1024px) and (min-height: 620px) and (hover: hover) and (pointer: fine)`
    : "not all";

/** GSAP animates colours from plain values, so these repeat the theme tokens. */
export const COLOR = { navy: "#032d60", chartreuse: "#a6e9c5", tangerine: "#ff6a3d" } as const;

/** 1 when moving to a later step, -1 when moving back. */
export type Direction = 1 | -1;

/** Adds one step's entrance to `tl`. Text it writes must end on the text React rendered. */
export type Enter = (tl: gsap.core.Timeline, panel: HTMLElement, direction: Direction) => void;

export const pick = <T extends Element = HTMLElement>(root: Element, selector: string) =>
  gsap.utils.toArray<T>(root.querySelectorAll(selector));

export { Flip };
