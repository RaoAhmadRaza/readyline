import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { processReport } from "@/components/report/server";
import { readBody, visitorIp } from "@/lib/request";
import { guestFrom, setGuest } from "@/mocks/check/guest";
import { currentAccount } from "@/mocks/learner";
import { ownQuestionsByRef } from "@/mocks/mock-exam/store";
import { hashed, hasTopic, memory, notify, questionsByRef, reportsAreStored, store } from "@/mocks/reports";

/** 1000 characters of text, at most 4 bytes each, plus the other fields. */
const MAX_BYTES = 16_000;
/** Higher than the 10 one device may send: an office shares one address. */
const PER_IP_PER_HOUR = 30;
/** Every attempt, refused ones too, so nobody can walk through the codes to see which exist. */
const ATTEMPTS_PER_IP_PER_HOUR = 120;

const answer = (status: number, error?: string) => NextResponse.json(error ? { success: false, error } : { success: true }, { status });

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
  const raw = await readBody(request, MAX_BYTES);
  if (raw === null) return answer(413, "Too long.");
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return answer(400, "Send JSON.");
  }
  // The guest id only spots a repeat within 24 hours; it is hashed for that and never stored with the report.
  const guest = guestFrom(request) ?? randomUUID();
  // A mock's questions count only for the learner whose mock it is. They stay out of the shared list: the public lookup reads that.
  const account = await currentAccount();
  const { status, error } = processReport(body, {
    questionsByRef: (ref) => [...questionsByRef(ref), ...(account ? ownQuestionsByRef(account.id, ref) : [])],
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
