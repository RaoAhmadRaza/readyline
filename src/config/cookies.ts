// Sign-in cookie names, shared by the server, the proxy and the browser. Each is listed in storage.ts.

export const SESSION_COOKIE = "rl_session";
/** Readable by scripts, "1" while signed in: it only decides what to draw first. The server never trusts it. */
export const SIGNED_IN_COOKIE = "rl_signed_in";
/** The exam chosen in the signed-in menu. */
export const EXAM_COOKIE = "rl_exam";
export const EXAM_COOKIE_MAX_AGE_S = 365 * 24 * 60 * 60;
/** The last notice closed on the home screen, so it stays closed without a flash. */
export const HOME_CLOSED_COOKIE = "rl_home_closed";
export const HOME_CLOSED_MAX_AGE_S = 90 * 24 * 60 * 60;
/** Removed together when a login ends. */
export const LOGIN_COOKIES = [SESSION_COOKIE, SIGNED_IN_COOKIE, EXAM_COOKIE, HOME_CLOSED_COOKIE];
/** Not a cookie: the proxy puts a signed-in page's own address here, so a login can return to it. */
export const PATH_HEADER = "x-readyline-path";
