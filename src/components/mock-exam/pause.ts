import { onReconnect } from "@/components/offline/connection";

/** Waits, but not longer than needed: it ends early when the connection is back or the caller gives up. */
export const pause = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve) => {
    if (signal?.aborted) return resolve();
    const end = () => {
      clearTimeout(timer);
      stop();
      signal?.removeEventListener("abort", end);
      resolve();
    };
    const timer = setTimeout(end, ms);
    const stop = onReconnect(end);
    signal?.addEventListener("abort", end);
  });
