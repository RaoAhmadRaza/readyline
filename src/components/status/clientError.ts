// What the browser may tell the server about an error. Used on both sides: the server checks everything again.

export type ClientError = { errorRef: string; message: string; stack: string; route: string; userAgent: string };

const MAX = { message: 500, stack: 4000, route: 200, userAgent: 300 } as const;
const REF = /^[0-9a-f]{6}$/;

/**
 * An error's text can quote a URL or what someone typed: query strings, fragments and email addresses never leave.
 * The lengths are bounded so a long text without spaces can't keep the server busy.
 */
const scrub = (text: string) => text.replace(/[?#][^\s)'"]*/g, "").replace(/[\w.%+-]{1,64}@[\w-]{1,63}(?:\.[\w-]{1,63})+/g, "[removed]");

/** Only the known fields, cut to length and scrubbed. Null when anything is missing or has the wrong shape. */
export function cleanClientError(body: unknown): ClientError | null {
  if (typeof body !== "object" || body === null) return null;
  const { errorRef, message, stack, route, userAgent } = body as Record<string, unknown>;
  if (typeof errorRef !== "string" || !REF.test(errorRef)) return null;
  if (typeof message !== "string" || typeof stack !== "string" || typeof route !== "string" || typeof userAgent !== "string") return null;
  if (!route.startsWith("/")) return null;
  return {
    errorRef,
    message: scrub(message).slice(0, MAX.message),
    stack: scrub(stack).slice(0, MAX.stack),
    route: scrub(route).slice(0, MAX.route),
    userAgent: scrub(userAgent).slice(0, MAX.userAgent),
  };
}
