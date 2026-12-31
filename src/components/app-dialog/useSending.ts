import { useRouter } from "next/navigation";
import { useRef, useState, useSyncExternalStore } from "react";
import { getSnapshot, noteFailure, ONLINE, serverError, subscribe } from "@/components/offline/connection";

const TIMEOUT_MS = 15_000;
const LOGGED_OUT = 401;

type Refusal = Error & { status: number; body: Record<string, unknown> };
const isRefusal = (error: unknown): error is Refusal => error instanceof Error && "body" in error;

/** One JSON request to our own API. Throws on anything but a 2xx, with the answer's status and body. */
export async function sendJson<T = unknown>(method: "PUT" | "POST" | "DELETE", url: string, body: object, signal = AbortSignal.timeout(TIMEOUT_MS)): Promise<T> {
  const response = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal });
  const answer = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok) throw Object.assign(serverError(url, response.status), { body: answer });
  return answer as T;
}

/** The page is out of date: reading it again leads to the login. */
export const isLoggedOut = (error: unknown) => (error as { status?: number } | null)?.status === LOGGED_OUT;

/**
 * Sending what a dialog asks for: once per press, never offline. `onRefused` handles an answer the dialog has words for,
 * and returns false for the rest, which become "failed".
 */
export function useSending() {
  const router = useRouter();
  const isOffline = useSyncExternalStore(subscribe, getSnapshot, () => ONLINE).status === "offline";
  const [state, setState] = useState<"idle" | "sending" | "failed">("idle");
  const isBusy = useRef(false);

  async function run(work: () => Promise<void>, onRefused: (status: number, body: Record<string, unknown>) => boolean = () => false) {
    if (isBusy.current || isOffline || !navigator.onLine) return;
    isBusy.current = true;
    setState("sending");
    try {
      await work();
      setState("idle");
    } catch (error) {
      if (isLoggedOut(error)) router.refresh();
      if (isRefusal(error) && onRefused(error.status, error.body)) return setState("idle");
      console.error("[dialog]", error);
      noteFailure(error);
      setState("failed");
    } finally {
      isBusy.current = false;
    }
  }

  return { isOffline, isSending: state === "sending", hasFailed: state === "failed", run, reset: () => setState("idle") };
}
