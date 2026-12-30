import { NextResponse, type NextRequest } from "next/server";
import { isOwnSite } from "@/lib/request";
import { currentAccount } from "@/mocks/learner";
import { reply } from "@/mocks/mock-exam/http";
import { isSampleOutcome, settleSample } from "@/mocks/checkout/orders";

/** POST outcome=paid|late|failed, from the sample payment page: what the payment company would tell us. Development only. */
export async function POST(request: NextRequest, { params }: RouteContext<"/api/checkout/[order]/sample">) {
  const account = await currentAccount();
  if (!account || !isOwnSite(request)) return reply({ error: "Unknown order." }, 404);
  const outcome = await request.formData().then((form) => form.get("outcome"), () => null);
  if (!isSampleOutcome(outcome)) return reply({ error: "Unknown outcome." }, 400);
  const order = settleSample(account.id, (await params).order, outcome);
  if (!order) return reply({ error: "Unknown order." }, 404);
  return NextResponse.redirect(new URL(`/checkout/done?order=${order.id}`, request.url), 303);
}
