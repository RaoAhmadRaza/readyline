"use client";

import { useSyncExternalStore } from "react";

/** In the prebuilt HTML, which can't know the date. Seen only without JavaScript, and for a moment while the page loads. */
const PREBUILT_YEAR = 2027;
const noSubscribe = () => () => {};

export const Year = () => useSyncExternalStore(noSubscribe, () => new Date().getFullYear(), () => PREBUILT_YEAR);
