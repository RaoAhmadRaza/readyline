import { useEffect, useState, useSyncExternalStore } from "react";
import { clearSignedInHint, isSignedInHint } from "@/lib/signedInHint";

type Access = Record<string, string>;
const NONE: Access = {};
const noSubscribe = () => () => {};

/** The exams this learner has now, each with its last day ("2028-01-04"). Guests never ask; until the answer, and without one, nothing is owned. */
export function useAccess(): Access {
  const hasHint = useSyncExternalStore(noSubscribe, isSignedInHint, () => false);
  const [access, setAccess] = useState(NONE);

  useEffect(() => {
    if (!hasHint) return;
    const request = new AbortController();
    fetch("/api/me", { signal: request.signal })
      .then(async (response) => {
        if (response.status === 401) return clearSignedInHint();
        if (!response.ok) throw new Error(`/api/me answered ${response.status}`);
        setAccess(((await response.json()) as { access: Access }).access);
      })
      .catch((error: unknown) => {
        if (!request.signal.aborted) console.error("[access] couldn't load", error);
      });
    return () => request.abort();
  }, [hasHint]);

  return access;
}
