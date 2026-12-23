"use client";

import { useEffect } from "react";

const GUEST_PREFIXES = ["rl:check:", "rl:plan:", "rl:plan-draft:"];

/** After sign-in (`?migrated=1`): the account holds the guest's check and plan now, so drop this device's copies. */
export function ForgetGuestCopies() {
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("migrated") !== "1") return;
    try {
      const keys = Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index) ?? "");
      for (const key of keys) if (GUEST_PREFIXES.some((prefix) => key.startsWith(prefix))) localStorage.removeItem(key);
    } catch (error) {
      console.error("Could not clear this device's guest copies:", error);
    }
    url.searchParams.delete("migrated");
    history.replaceState(history.state, "", `${url.pathname}${url.search}${url.hash}`);
  }, []);
  return null;
}
