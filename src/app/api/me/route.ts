import { NextResponse } from "next/server";
import { SESSION_COOKIE, SIGNED_IN_COOKIE } from "@/config/cookies";
import { currentAccount, currentExam, menuLearner } from "@/mocks/learner";

/** What the menu shows, for the study guide: its pages are prebuilt, so they ask after loading. 401 also clears a stale hint. */
export async function GET() {
  const account = await currentAccount();
  const headers = { "Cache-Control": "private, no-store" };
  if (account) return NextResponse.json({ learner: menuLearner(account, await currentExam()) }, { headers });
  const response = NextResponse.json({ error: "Not signed in." }, { status: 401, headers });
  for (const name of [SESSION_COOKIE, SIGNED_IN_COOKIE]) response.cookies.delete(name);
  return response;
}
