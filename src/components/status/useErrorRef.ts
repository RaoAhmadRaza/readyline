"use client";

import { useEffect, useState } from "react";
import { cleanClientError } from "./clientError";
import { errorRefOf, randomRef } from "./errorRef";

const digestOf = (error: unknown) => {
  const digest = (error as { digest?: unknown } | null)?.digest;
  return typeof digest === "string" ? digest : null;
};

/** Errors that only happened here: the server gets the details with the ref. Failing to tell it changes nothing. */
function tellServer(errorRef: string, error: unknown) {
  const details = cleanClientError({
    errorRef,
    message: error instanceof Error ? error.message : String(error),
    stack: (error instanceof Error && error.stack) || "",
    route: location.pathname,
    userAgent: navigator.userAgent,
  });
  fetch("/api/client-errors", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(details),
    keepalive: true,
  }).catch(() => {});
}

/** One ref per error, however often the page shows it. */
const refs = new WeakMap<object, Promise<string>>();

async function makeRef(error: unknown) {
  const digest = digestOf(error);
  // Hashing needs a secure page: over plain http the error is reported like one without a digest.
  if (digest !== null && crypto.subtle) return errorRefOf(digest);
  const ref = randomRef();
  tellServer(ref, error);
  return ref;
}

function refFor(error: unknown) {
  if (typeof error !== "object" || error === null) return makeRef(error);
  const ref = refs.get(error) ?? makeRef(error);
  refs.set(error, ref);
  return ref;
}

/** "7f3a2c", a moment after the page shows; null until then. */
export function useErrorRef(error: unknown) {
  const [errorRef, setErrorRef] = useState<string | null>(null);
  useEffect(() => {
    let isCurrent = true;
    void refFor(error).then((ref) => isCurrent && setErrorRef(ref));
    return () => {
      isCurrent = false;
    };
  }, [error]);
  return errorRef;
}
