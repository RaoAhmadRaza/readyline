export const LOG_OUT_URL = "/api/auth/logout";
export const LOG_OUT_FAILED = "Couldn't log you out. Try again.";

/**
 * Logs out, on every device if asked, then opens the landing page as a full load, so nothing signed-in stays in memory.
 * False if it failed.
 */
export async function logOut(isEverywhere = false) {
  try {
    const { ok } = await fetch(LOG_OUT_URL, { method: "POST", ...(isEverywhere && { body: new URLSearchParams({ everywhere: "1" }) }) });
    if (ok) window.location.replace("/");
    return ok;
  } catch (error) {
    console.error("[menu] log out failed", error);
    return false;
  }
}
