"use client";

import { useSyncExternalStore } from "react";
import { backByText } from "@/config/maintenance";

const never = () => () => {};

/** The end time in the viewer's own zone; in UTC until (or without) JavaScript. */
export function BackBy({ endsAt, utcText }: { endsAt: string; utcText: string }) {
  return useSyncExternalStore(
    never,
    () => backByText(endsAt, Date.now(), Intl.DateTimeFormat().resolvedOptions().timeZone),
    () => utcText,
  );
}
