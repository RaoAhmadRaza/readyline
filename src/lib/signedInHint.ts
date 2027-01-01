import { useSyncExternalStore } from "react";
import { SIGNED_IN_COOKIE } from "@/config/cookies";

/** Browser only. A hint for what to draw: anything private still comes from the server, which checks the session. */
export const isSignedInHint = () => document.cookie.split("; ").includes(`${SIGNED_IN_COOKIE}=1`);

const noSubscribe = () => () => {};
/** The same hint on a prebuilt page: false in its HTML, right before the first paint after that. */
export const useSignedInHint = () => useSyncExternalStore(noSubscribe, isSignedInHint, () => false);

export const clearSignedInHint = () => {
  document.cookie = `${SIGNED_IN_COOKIE}=; path=/; max-age=0`;
};
