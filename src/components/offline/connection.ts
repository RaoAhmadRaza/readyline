// One view of the connection for the whole page. The offline bar shows it; the queues wait for it.
// It listens only while something on the page subscribes.

export type Connection = {
  /** "back" lasts 2 s, once the server has really answered: the bar says "Back online" and the queues send. */
  status: "online" | "offline" | "back";
  /** Something is waiting to be sent, or was until just now. */
  hasUnsent: boolean;
};

const DEBOUNCE_MS = 1_000;
const BACK_MS = 2_000;
const FIRST_WAIT_MS = 5_000;
const MAX_WAIT_MS = 60_000;
const HEALTH_TIMEOUT_MS = 4_000;
/** Tries in a row before the learner is told: network errors while the server looks healthy, or server errors. */
const MAX_TRIES = 5;

export const ONLINE: Connection = { status: "online", hasUnsent: false };

let snapshot = ONLINE;
/** The connection may have dropped; for up to a second we don't know. */
let isSuspect = false;
let isProbing = false;
let wait = FIRST_WAIT_MS;
let debounce: ReturnType<typeof setTimeout> | undefined;
let nextProbe: ReturnType<typeof setTimeout> | undefined;
let backTimer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

const emit = () => [...listeners].forEach((listener) => listener());
function update(next: Partial<Connection>) {
  snapshot = { ...snapshot, ...next };
  emit();
}

/** The server answers, and the connection didn't drop again while we asked. */
async function isHealthy() {
  try {
    const { ok } = await fetch("/api/health", { method: "HEAD", cache: "no-store", signal: AbortSignal.timeout(HEALTH_TIMEOUT_MS) });
    return ok && navigator.onLine;
  } catch {
    return false; // still offline
  }
}

function goOffline() {
  clearTimeout(backTimer);
  wait = FIRST_WAIT_MS;
  update({ status: "offline" });
  // "Online" with an unreachable server fires no event when it ends, so keep asking.
  if (navigator.onLine) nextProbe = setTimeout(() => void probe(), wait);
}

function goBack() {
  update({ status: "back" });
  backTimer = setTimeout(() => update(ONLINE), BACK_MS);
}

/** Offline until the server answers. Asked on the browser's "online" event, then after 5 s, 10 s … 60 s. */
async function probe() {
  if (isProbing || snapshot.status !== "offline" || !navigator.onLine) return;
  clearTimeout(nextProbe);
  isProbing = true;
  const isReachable = await isHealthy();
  isProbing = false;
  if (listeners.size === 0 || snapshot.status !== "offline") return;
  if (isReachable) return goBack();
  nextProbe = setTimeout(() => void probe(), wait);
  wait = Math.min(wait * 2, MAX_WAIT_MS);
}

/** After a second: a blip is over, or we're offline. */
function suspect() {
  if (isSuspect || snapshot.status === "offline" || listeners.size === 0) return;
  isSuspect = true;
  emit();
  debounce = setTimeout(async () => {
    const isBlip = navigator.onLine && (await isHealthy());
    if (listeners.size === 0) return;
    isSuspect = false;
    if (isBlip) update({ hasUnsent: false }); // whoever waited goes now
    else goOffline();
  }, DEBOUNCE_MS);
}

const onOnline = () => {
  wait = FIRST_WAIT_MS;
  void probe();
};

export function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    window.addEventListener("offline", suspect);
    window.addEventListener("online", onOnline);
    if (!navigator.onLine) snapshot = { ...ONLINE, status: "offline" };
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size > 0) return;
    window.removeEventListener("offline", suspect);
    window.removeEventListener("online", onOnline);
    [debounce, nextProbe, backTimer].forEach(clearTimeout);
    snapshot = ONLINE;
    isSuspect = false;
  };
}

export const getSnapshot = () => snapshot;

/** What our API calls throw on a non-2xx, so a server that's in trouble can be told from a refusal. */
export const serverError = (url: string, status: number) => Object.assign(new Error(`${url} answered ${status}`), { status });

/** fetch rejects with a TypeError when it can't reach the server at all. */
const isNetworkError = (error: unknown) => error instanceof TypeError;

/** Call with the error of a failed request to our API: it may be the first sign that the connection is gone. */
export function noteFailure(error: unknown) {
  if (isNetworkError(error)) suspect();
}

const isConnected = () => navigator.onLine && !isSuspect && snapshot.status !== "offline";

/** Runs `listener` each time the connection is back (confirmed by the server after a real outage). */
export function onReconnect(listener: () => void) {
  let wasConnected = isConnected();
  return subscribe(() => {
    const isNow = isConnected();
    const isBack = isNow && !wasConnected;
    wasConnected = isNow;
    if (isBack) listener();
  });
}

const whenConnected = () =>
  new Promise<void>((resolve) => {
    const stop = onReconnect(() => {
      stop();
      resolve();
    });
  });

const isServerTrouble = (error: unknown) =>
  ((error as { status?: number } | null)?.status ?? 0) >= 500 || (error instanceof DOMException && error.name === "TimeoutError");

/**
 * Sends one answer, waiting for the connection first. Once it has waited, a server that can't take it yet is asked
 * again after 5 s, 10 s … A server error while online is thrown at once, so the card can offer "Try again".
 */
export async function sendWhenConnected<T>(send: () => Promise<T>, onWaiting: (isWaiting: boolean) => void): Promise<T> {
  let hasWaited = false;
  for (let tries = 1; ; tries++) {
    if (!isConnected()) {
      hasWaited = true;
      update({ hasUnsent: true });
      onWaiting(true);
      await whenConnected();
      onWaiting(false);
    }
    try {
      return await send();
    } catch (error) {
      if (tries >= MAX_TRIES) throw error;
      if (isNetworkError(error)) suspect();
      else if (hasWaited && isServerTrouble(error)) {
        const pause = Math.min(FIRST_WAIT_MS * 2 ** (tries - 1), MAX_WAIT_MS);
        await new Promise((resolve) => setTimeout(resolve, pause));
      } else throw error;
    }
  }
}
