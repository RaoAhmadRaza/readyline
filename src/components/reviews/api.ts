import { noteFailure, serverError } from "@/components/offline/connection";
import type { StartBody } from "./types";

const TIMEOUT_MS = 10_000;

async function send(url: string, method: "POST" | "PUT", body: object) {
  const response = await fetch(url, {
    method,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  }).catch((error: unknown) => {
    noteFailure(error);
    throw error;
  });
  if (!response.ok) throw serverError(url, response.status);
  return response.json() as Promise<unknown>;
}

/** The address of the new set. Throws with `status` 409 when nothing is left to do. */
export const startSet = async (exam: string, body: StartBody) => ((await send(`/api/reviews/${exam}/start`, "POST", body)) as { url: string }).url;

/** `savedAt: null` removes the question; its old time puts it back. */
export const putSaved = (exam: string, id: string, savedAt: string | null) => send(`/api/reviews/${exam}/saved`, "PUT", { id, savedAt });
