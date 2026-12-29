import { HOME_CLOSED_COOKIE, HOME_CLOSED_MAX_AGE_S } from "@/config/cookies";

/** Remembers the closed card on this device. The server reads it, so the card doesn't flash on the next visit. */
export function rememberClosed(id: string) {
  document.cookie = `${HOME_CLOSED_COOKIE}=${encodeURIComponent(id)}; Path=/; Max-Age=${HOME_CLOSED_MAX_AGE_S}; SameSite=Lax`;
}

/** The closed card is gone, so the keyboard continues at the main heading. */
export const focusTitle = () => document.querySelector<HTMLElement>("[data-home-title]")?.focus({ preventScroll: true });
