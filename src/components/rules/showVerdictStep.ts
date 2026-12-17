import { prefersReducedMotion } from "@/lib/motion";
import { PIN_QUERY } from "../see-it-work/motion/setup";

const GIVE_UP_MS = 4000;

const isOnScreen = (el: Element) => {
  const { top, bottom } = el.getBoundingClientRect();
  return top > 0 && bottom < window.innerHeight;
};

/** Goes up to section 4's last step and puts the focus on its "What if?" handle. */
export function showVerdictStep() {
  const handle = document.querySelector<HTMLElement>("#see-panel-verdict [role='slider']")!;
  document.getElementById("see-tab-verdict")!.click(); // while section 4 is pinned, this also scrolls there
  if (!window.matchMedia(PIN_QUERY).matches) handle.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "center" });

  const giveUpAt = performance.now() + GIVE_UP_MS;
  const focusWhenShown = () => {
    if (!handle.closest("[inert]") && isOnScreen(handle)) handle.focus({ preventScroll: true });
    else if (performance.now() < giveUpAt) requestAnimationFrame(focusWhenShown);
  };
  requestAnimationFrame(focusWhenShown);
}
