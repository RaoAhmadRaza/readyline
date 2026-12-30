import type { NextRequest } from "next/server";
import { currentAccount } from "@/mocks/learner";
import { reply } from "@/mocks/mock-exam/http";
import { getOrder } from "@/mocks/checkout/orders";

/** GET → { status }: what the waiting page asks for. The same answer for an unknown order and someone else's. */
export async function GET(_: NextRequest, { params }: RouteContext<"/api/checkout/[order]">) {
  const account = await currentAccount();
  if (!account) return reply({ error: "Log in first." }, 401);
  const order = getOrder(account.id, (await params).order);
  return order ? reply({ status: order.status }) : reply({ error: "Unknown order." }, 404);
}
