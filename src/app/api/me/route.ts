import { NextResponse } from "next/server";
import { SESSION_COOKIE, SIGNED_IN_COOKIE } from "@/config/cookies";
import { settingsOf } from "@/mocks/account/settings";
import { accessDates } from "@/mocks/checkout/orders";
import { currentAccount, currentExam, menuLearner } from "@/mocks/learner";

/**
 * What the menu shows, how the page looks, and the exams already bought. Prebuilt pages (study guide, pricing, exam pages)
 * ask after loading. 401 also clears a stale hint.
 */
export async function GET() {
  const account = await currentAccount();
  const headers = { "Cache-Control": "private, no-store" };
  if (account) {
    const { textSize, lessMovement } = settingsOf(account.id);
    return NextResponse.json({ learner: menuLearner(account, await currentExam()), look: { textSize, lessMovement }, access: accessDates(account) }, { headers });
  }
  const response = NextResponse.json({ error: "Not signed in." }, { status: 401, headers });
  for (const name of [SESSION_COOKIE, SIGNED_IN_COOKIE]) response.cookies.delete(name);
  return response;
}
