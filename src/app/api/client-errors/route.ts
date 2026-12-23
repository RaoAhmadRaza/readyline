import { createHmac, randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createLimiter } from "@/components/contact/rules";
import { cleanClientError } from "@/components/status/clientError";
import { readBody, visitorIp } from "@/lib/request";

const MAX_BYTES = 32_000;
const PER_IP_PER_HOUR = 60;

// ponytail: per process, like the other limits; a shared limiter store once there is one.
const limiter = createLimiter();
/** Changes on every start, so the hash can't be turned back into an address. */
const salt = randomBytes(32);
const hashed = (ip: string) => createHmac("sha256", salt).update(ip).digest("base64url");

const answer = (status: number) => new NextResponse(null, { status });

/** POST /api/client-errors: an error that only happened in a browser, logged with the ref its page shows. */
export async function POST(request: NextRequest) {
  // JSON only: another site's form can't send it without asking first.
  if (!request.headers.get("content-type")?.startsWith("application/json")) return answer(415);
  if (!limiter.allow(hashed(visitorIp(request)), PER_IP_PER_HOUR, Date.now())) return answer(429);
  const raw = await readBody(request, MAX_BYTES);
  if (raw === null) return answer(413);
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return answer(400);
  }
  const error = cleanClientError(body);
  if (!error) return answer(400);
  // As JSON, so nothing in it can start a log line of its own.
  console.error(`[client error] ${JSON.stringify({ ...error, time: new Date().toISOString() })}`);
  return answer(204);
}
