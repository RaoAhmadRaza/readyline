import { NextResponse, type NextRequest } from "next/server";
import { EXAM_COOKIE, HOME_CLOSED_COOKIE, SESSION_COOKIE, SIGNED_IN_COOKIE } from "@/config/cookies";
import { deleteEverything } from "@/mocks/account/facts";
import { accountRequest } from "@/mocks/account/http";
import { normalizeEmail } from "@/mocks/authRules";
import { reply } from "@/mocks/mock-exam/http";

/** DELETE { email } → { deleted: true }, and the login goes with it. The learner types their address, and it is checked here too. */
export async function DELETE(request: NextRequest) {
  const asked = await accountRequest(request);
  if (asked instanceof NextResponse) return asked;
  const { account, body } = asked;
  if (typeof body.email !== "string" || normalizeEmail(body.email) !== account.email) return reply({ error: "That isn't this account's email." }, 422);
  deleteEverything(account.id);
  const response = reply({ deleted: true });
  for (const name of [SESSION_COOKIE, SIGNED_IN_COOKIE, EXAM_COOKIE, HOME_CLOSED_COOKIE]) response.cookies.delete(name);
  return response;
}
