import { MotionPathPlugin } from "gsap/MotionPathPlugin";
import { gsap, prefersReducedMotion } from "@/lib/motion";
import { land, launch, setToast } from "./cartStore";

gsap.registerPlugin(MotionPathPlugin);

const FLIGHT_SECONDS = 0.8;
const CHIP_SIZE = 64;
const CHIP_RADIUS = 12;
const END_SCALE = 0.3;
const SHRINK_SECONDS = 0.35;
const PHONE = "(max-width: 767px)";
const BUMP = { duration: 450, easing: "cubic-bezier(0.34, 2.2, 0.64, 1)" };

const bump = (target: Element | null) => void target?.animate({ scale: [1, 1.25, 1] }, BUMP);

/** The cart button, or null when the nav is scrolled away. Phones bring the nav back instead. */
const findButton = () => {
  const button = document.querySelector<HTMLElement>("[data-cart-button]");
  const nav = button?.closest("[data-nav]");
  if (!nav?.hasAttribute("data-hidden")) return button;
  if (!window.matchMedia(PHONE).matches) return null;
  nav.removeAttribute("data-hidden");
  return button;
};

/** Centre of the cart button once the nav is down, or the corner where the toast appears. */
const targetOf = (button: HTMLElement | null) => {
  if (!button) return { x: document.documentElement.clientWidth - 60, y: 52 };
  const box = button.getBoundingClientRect();
  const nav = button.closest("[data-nav]");
  return { x: box.left + box.width / 2, y: nav ? nav.clientHeight / 2 : box.top + box.height / 2 };
};

/** Throws a copy of a product's cover into the cart along an arc, then bumps the cart button or shows the toast. */
export async function flyToCart(cover: HTMLElement) {
  const button = findButton();
  const arrive = () => {
    if (button) bump(button);
    else setToast(true);
  };
  if (prefersReducedMotion()) {
    if (!button) setToast(true);
    return;
  }

  const box = cover.getBoundingClientRect();
  const end = targetOf(button);
  const start = { x: box.left + box.width / 2, y: box.top + box.height / 2 };
  const path = [
    { x: (end.x - start.x) / 2, y: Math.max(24 - start.y, (end.y - start.y) / 2 - Math.abs(end.x - start.x) * 0.2 - 60) },
    { x: end.x - start.x, y: end.y - start.y },
  ];
  const chipScale = CHIP_SIZE / cover.offsetWidth;

  const copy = cover.cloneNode(true) as HTMLElement;
  copy.setAttribute("aria-hidden", "true");
  copy.classList.add("cart-flyer");
  Object.assign(copy.style, {
    transform: "none",
    left: `${start.x - cover.offsetWidth / 2}px`,
    top: `${start.y - cover.offsetHeight / 2}px`,
    width: `${cover.offsetWidth}px`,
    height: `${cover.offsetHeight}px`,
  });
  (cover.closest("section") ?? document.body).append(copy); // inside its section, so its styles still apply

  launch();
  try {
    await gsap
      .timeline()
      .to(copy, { motionPath: { path, curviness: 1.2 }, duration: FLIGHT_SECONDS, ease: "power2.inOut" }, 0)
      .to(copy, { scale: chipScale, borderRadius: CHIP_RADIUS / chipScale, duration: SHRINK_SECONDS, ease: "power3.out" }, 0)
      .to(copy, { scale: chipScale * END_SCALE, opacity: 0, duration: 0.2, ease: "power2.in" }, FLIGHT_SECONDS - 0.2);
  } finally {
    copy.remove();
    land();
    arrive();
  }
}
