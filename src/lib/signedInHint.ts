import { SIGNED_IN_COOKIE } from "@/config/cookies";

/** Browser only. A hint for what to draw: anything private still comes from the server, which checks the session. */
export const isSignedInHint = () => document.cookie.split("; ").includes(`${SIGNED_IN_COOKIE}=1`);

export const clearSignedInHint = () => {
  document.cookie = `${SIGNED_IN_COOKIE}=; path=/; max-age=0`;
};
