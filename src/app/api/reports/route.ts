import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { processReport } from "@/components/report/server";
import { guestFrom, setGuest } from "@/mocks/check/guest";
import { hashed, hasTopic, memory, notify, questionsByRef, reportsAreStored, store } from "@/mocks/reports";

/** 1000 characters of text, at most 4 bytes each, plus the other fields. */
const MAX_BYTES = 16_000;
/** Higher than the 10 one device may send: an office shares one address. */
const PER_IP_PER_HOUR = 30;
/** Every attempt, refused ones too, so nobody can walk through the codes to see which exist. */
const ATTEMPTS_PER_IP_PER_HOUR = 120;

const answer = (status: number, error?: string) => NextResponse.json(error ? { success: false, error } : { success: true }, { status });

/** The first address in X-Forwarded-For is the visitor's on Vercel, which sets the header itself. */
const visitorIp = (request: NextRequest) =>
  request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";

/** The body as text, or null as soon as it passes the limit: a length header can be missing or wrong. */
async function readBody(request: NextRequest): Promise<string | null> {
  if (!request.body) return "";
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of request.body as unknown as AsyncIterable<Uint8Array>) {
    size += chunk.byteLength;
    if (size > MAX_BYTES) return null; // leaving the loop cancels the stream
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}

/** POST /api/reports: 201 stored, 200 already had it, 409 reported in the last 24 hours, 429 too many. No sign-in. */
export async function POST(request: NextRequest) {
  // JSON only: another site's form can't send it without asking first.
  if (!request.headers.get("content-type")?.startsWith("application/json")) return answer(415, "Send JSON.");
  if (!reportsAreStored()) {
    console.error("[reports] No report storage is set up, so the report was refused. It stays queued on the learner's device.");
    return answer(503, "Reports can't be stored yet.");
  }
  const hashedIp = hashed(visitorIp(request));
  if (!memory.limiter.allow(`attempt:${hashedIp}`, ATTEMPTS_PER_IP_PER_HOUR, Date.now())) return answer(429, "Too many reports.");
  const raw = await readBody(request);
  if (raw === null) return answer(413, "Too long.");
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return answer(400, "Send JSON.");
  }
  // The guest id only spots a repeat within 24 hours; it is hashed for that and never stored with the report.
  const guest = guestFrom(request) ?? randomUUID();
  const { status, error } = processReport(body, {
    questionsByRef,
    hasTopic,
    store,
    limiter: memory.limiter,
    recent: memory.recent,
    hashedIp,
    hashedDevice: hashed(guest),
    // ponytail: no accounts yet. Read the id from the verified session here, never from the body.
    accountId: null,
    now: Date.now(),
    perIpPerHour: PER_IP_PER_HOUR,
    notify,
  });
  const response = answer(status, error);
  return status === 201 ? setGuest(response, guest) : response;
}
