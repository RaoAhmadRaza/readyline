import { NextResponse, type NextRequest } from "next/server";
import { REASON_LIMIT } from "@/components/account/logic";
import { requestRefund } from "@/mocks/account/facts";
import { examRequest } from "@/mocks/account/http";
import { badRequest, reply } from "@/mocks/mock-exam/http";

/** POST { exam, receipt, product, reason? } → { requested: true }. 409 when the rule no longer allows it. */
export async function POST(request: NextRequest) {
  const asked = await examRequest(request);
  if (asked instanceof NextResponse) return asked;
  const { receipt, product, reason = "" } = asked.body;
  if (typeof receipt !== "string" || typeof product !== "string" || typeof reason !== "string" || reason.length > REASON_LIMIT) return badRequest();
  const result = requestRefund(asked.account, asked.exam, asked.sample, { receipt, product }, reason.trim());
  if (result === "unknown") return reply({ error: "Unknown receipt." }, 404);
  return result === "closed" ? reply({ error: "A refund isn't possible any more." }, 409) : reply({ requested: true });
}
