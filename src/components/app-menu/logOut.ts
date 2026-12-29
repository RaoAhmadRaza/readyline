export const LOG_OUT_URL = "/api/auth/logout";
export const LOG_OUT_FAILED = "Couldn't log you out. Try again.";

/** Logs out, then opens the landing page as a full load, so nothing signed-in stays in memory. False if it failed. */
export async function logOut() {
  try {
    const { ok } = await fetch(LOG_OUT_URL, { method: "POST" });
    if (ok) window.location.replace("/");
    return ok;
  } catch (error) {
    console.error("[menu] log out failed", error);
    return false;
  }
}
