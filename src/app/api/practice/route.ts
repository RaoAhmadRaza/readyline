import { NextResponse, type NextRequest } from "next/server";
import { currentAccount } from "@/mocks/learner";
import { badRequest, jsonBody, reply } from "@/mocks/practice/http";
import { startSet } from "@/mocks/practice/start";

/** POST { exam, section, size, mode } → { url } of a new set. Development only: the questions are drafts. */
export async function POST(request: NextRequest) {
  const account = await currentAccount();
  if (!account) return reply({ error: "Log in first." }, 401);
  const body = await jsonBody(request);
  if (body instanceof NextResponse) return body;
  const started = startSet(account, body);
  if ("url" in started) return reply(started, 201);
  if (started.refused === "limit") return reply({ reason: "limit" }, 403);
  return started.refused === "bad" ? badRequest() : reply({ error: "No practice questions for this exam." }, 404);
}
