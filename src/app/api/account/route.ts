import { NextResponse, type NextRequest } from "next/server";
import { LOGIN_COOKIES } from "@/config/cookies";
import { GUEST_COOKIE } from "@/data/checks/sessionStore";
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
  deleteEverything(account);
  const response = reply({ deleted: true });
  // The guest id too: an unfinished check would otherwise move into the next account made in this browser.
  for (const name of [...LOGIN_COOKIES, GUEST_COOKIE]) response.cookies.delete(name);
  return response;
}
