// Which pages need a login, and which address a login may return to. Pure and import-free: the proxy, the server and tests share it.

/** The signed-in pages (screens 17 to 30), the study guide and checkout. */
const PAGE = /^\/(?:home|start|account|checkout|exams\/[a-z0-9-]+\/(?:my-plan|practice|reviews|mocks|exam-day|guide))(?:\/[\w-]+)*$/;
/** The guide is for everyone, and checkout (28) asks for the email itself. */
const OPEN = /^\/(?:checkout|exams\/[a-z0-9-]+\/guide)(?:\/|$)/;
const QUERY = /^[\w=&-]*$/;
const MAX_LENGTH = 300;

/**
 * `value` if it is one of our own signed-in or guide addresses, else null. An allowlist: a full address, "//", a backslash,
 * an encoded character, /api or /auth never matches, so a login link can't send anyone to another site.
 */
export function nextPath(value: unknown): string | null {
  if (typeof value !== "string" || value.length > MAX_LENGTH) return null;
  const [path, query = "", ...rest] = value.split("?");
  return rest.length === 0 && PAGE.test(path) && QUERY.test(query) ? value : null;
}

/** Pages that send a signed-out visitor to the login. */
export const needsLogin = (pathname: string) => PAGE.test(pathname) && !OPEN.test(pathname);

/** The login that returns to `path` (already checked by `nextPath`), or the plain login. */
export const loginPath = (path: string | null) => (path ? `/login?next=${encodeURIComponent(path)}` : "/login");

/** Adds one query value, keeping a "#…" at the end. */
export function withParam(path: string, name: string, value: string) {
  const [address, hash] = path.split("#");
  return `${address}${address.includes("?") ? "&" : "?"}${name}=${value}${hash === undefined ? "" : `#${hash}`}`;
}
