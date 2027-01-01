"use client";

// A stand-in for the signed-in session until Supabase is connected. Read from this device only:
// localStorage "rl:mock-session" = { "signedIn": true }. What a learner has bought comes from the server (useAccess).
// Signed in means that value or the real login's hint cookie, so pricing and the report dialog agree with the menu.
// It only changes what they show; it grants nothing. Replace with the real session.
import { useSyncExternalStore } from "react";
import { isSignedInHint } from "@/lib/signedInHint";

export type MockSession = { signedIn: boolean };

const KEY = "rl:mock-session";
const NONE: MockSession = { signedIn: false };
const SIGNED_IN: MockSession = { signedIn: true };
let cache: { raw: string | null; session: MockSession } = { raw: null, session: NONE };

function parse(raw: string | null): MockSession {
  try {
    return JSON.parse(raw ?? "null")?.signedIn === true ? SIGNED_IN : NONE;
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
