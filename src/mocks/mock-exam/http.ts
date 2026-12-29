// What the mock's routes share. Every answer is private to one learner and changes by the second.
import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { readBody } from "@/lib/request";
import { currentAccount } from "@/mocks/learner";
import { getAttempt } from "./store";

const MAX_BYTES = 32 * 1024;

export const reply = <T>(body: T, status = 200) => NextResponse.json(body, { status, headers: { "cache-control": "no-store" } });

/** The signed-in learner's attempt. Null when signed out, too. */
export async function ownAttempt(id: string) {
  const account = await currentAccount();
  return account && getAttempt(id, account.id);
}

/** The same answer for an attempt that doesn't exist and one that isn't this learner's. */
export const notFound = () => reply({ error: "Unknown mock." }, 404);
export const badRequest = () => reply({ error: "That isn't something this page sends." }, 400);

/** The JSON body as an object, or the response that refuses it. */
export async function jsonBody(request: NextRequest): Promise<Record<string, unknown> | NextResponse> {
  if (!request.headers.get("content-type")?.startsWith("application/json")) return reply({ error: "Send JSON." }, 415);
  const text = await readBody(request, MAX_BYTES);
  if (text === null) return reply({ error: "Too large." }, 413);
  try {
    const body: unknown = JSON.parse(text);
    return typeof body === "object" && body !== null && !Array.isArray(body) ? (body as Record<string, unknown>) : badRequest();
  } catch {
    return badRequest();
  }
}
