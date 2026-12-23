const REF_BYTES = 3; // 6 hex characters

const hex = (bytes: Uint8Array) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");

/** The short code a learner can quote. The server log and the browser both make it from the error's digest. */
export async function errorRefOf(digest: string): Promise<string> {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(digest));
  return hex(new Uint8Array(hash, 0, REF_BYTES));
}

/** For an error that only happened in the browser, so it has no digest. */
export const randomRef = () => hex(crypto.getRandomValues(new Uint8Array(REF_BYTES)));
