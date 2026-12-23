import type { Instrumentation } from "next";
import { errorRefOf } from "@/components/status/errorRef";

/** Every server error, with the ref its error page shows, so support can find it. Next logs the error itself, with the digest. */
export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  const digest = (error as { digest?: unknown } | null)?.digest;
  if (typeof digest !== "string") return; // never reached an error page: Next's own log line has it
  const entry = { errorRef: await errorRefOf(digest), digest, route: request.path.split("?")[0], page: context.routePath, time: new Date().toISOString() };
  console.error(`[error] ${JSON.stringify(entry)}`);
};
