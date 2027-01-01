// "How it looks" on the Account page (screen 23): text size and less movement. Pure.

export const TEXT_SIZES = ["normal", "large", "larger"] as const;
export type TextSize = (typeof TEXT_SIZES)[number];
export const isTextSize = (value: unknown): value is TextSize => TEXT_SIZES.some((size) => size === value);

export type LookSettings = { textSize: TextSize; lessMovement: boolean };

/** This device's copy. The study guide's pages are prebuilt, so their script reads it before the first paint. */
export const LOOK_KEY = "rl:look";

/** Shows a choice at once, on this page and on the ones Next keeps in memory. A page load reads the saved choice. */
export function showLook(change: Partial<LookSettings>) {
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(LOOK_KEY) ?? "null");
    localStorage.setItem(LOOK_KEY, JSON.stringify({ ...Object(kept), ...change }));
  } catch {
    // Storage blocked or damaged: the guide shows the choice once /api/me has answered.
  }
  for (const mark of document.querySelectorAll<HTMLElement>("[data-look]")) {
    if (change.textSize !== undefined) mark.dataset.look = change.textSize;
    if (change.lessMovement !== undefined) mark.dataset.still = String(change.lessMovement);
  }
}

/** For movement that a script starts: the choice on the Account page, or the device's own. CSS follows both by itself. */
export const wantsLessMovement = () =>
  document.querySelector('[data-look][data-still="true"]') !== null || matchMedia("(prefers-reduced-motion: reduce)").matches;
