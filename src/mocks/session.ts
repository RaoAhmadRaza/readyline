"use client";

// A stand-in for the signed-in session until Supabase is connected. Read from this device only:
// localStorage "rl:mock-session" = { "signedIn": true, "access": { "<exam slug>": "YYYY-MM-DD" } }.
// Signed in means that value or the real login's hint cookie, so pricing and the report dialog agree with the menu.
// It only changes what they show; it grants nothing. Replace with the real session.
import { useSyncExternalStore } from "react";
import { isSignedInHint } from "@/lib/signedInHint";

export type MockSession = { signedIn: boolean; access: Record<string, string> };

const KEY = "rl:mock-session";
const NONE: MockSession = { signedIn: false, access: {} };
const SIGNED_IN: MockSession = { signedIn: true, access: {} };
let cache: { raw: string | null; session: MockSession } = { raw: null, session: NONE };

/** "2027-02-30" or "2027-99-99" is not a day: formatting it would throw and take the page down. */
const isRealDay = (date: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(date) && dayStarts(Date.parse(`${date}T00:00:00Z`), date);
const dayStarts = (time: number, date: string) => !Number.isNaN(time) && new Date(time).toISOString().startsWith(date);

function parse(raw: string | null): MockSession {
  try {
    const data = JSON.parse(raw ?? "null");
    if (!data || data.signedIn !== true) return NONE;
    const access = Object.fromEntries(
      Object.entries(typeof data.access === "object" && data.access ? data.access : {}).filter(
        ([, date]) => typeof date === "string" && isRealDay(date),
      ),
    ) as Record<string, string>;
    return { signedIn: true, access };
  } catch {
    return NONE;
  }
}

const read = () => {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    // storage blocked: signed out
  }
  if (raw !== cache.raw) cache = { raw, session: parse(raw) };
  return cache.session === NONE && isSignedInHint() ? SIGNED_IN : cache.session;
};

const subscribe = (listener: () => void) => {
  window.addEventListener("storage", listener);
  return () => window.removeEventListener("storage", listener);
};

/** Signed out on the server and during hydration, then this device's mock. */
export const useMockSession = () => useSyncExternalStore(subscribe, read, () => NONE);
