import { NextResponse, type NextRequest } from "next/server";
import { COMPANY_LIMITS, readCompany } from "@/components/checkout/logic";
import type { Company } from "@/components/checkout/types";
import { currentAccount } from "@/mocks/learner";
import { badRequest, jsonBody, reply } from "@/mocks/mock-exam/http";
import { hasSample } from "@/mocks/mock-exam/store";
import { startOrder } from "@/mocks/checkout/orders";

const isExams = (value: unknown): value is string[] => Array.isArray(value) && value.length > 0 && value.every((exam) => typeof exam === "string") && new Set(value).size === value.length;

/** undefined: not something the page sends. */
function companyFrom(value: unknown): Company | null | undefined {
  if (value === null) return null;
  if (typeof value !== "object") return undefined;
  const sent = value as Record<string, unknown>;
  const fields = (Object.keys(COMPANY_LIMITS) as (keyof Company)[]).map((key) => [key, sent[key]] as const);
  if (!fields.every(([key, text]) => typeof text === "string" && text.length <= COMPANY_LIMITS[key])) return undefined;
  const company = readCompany(Object.fromEntries(fields) as Company);
  return company === "name" ? undefined : company;
}

/**
 * POST { exams, country, company, totalCents, startNow: true, sample? } → 201 { url } of the payment company's page.
 * 409 { reason }: "total" (with the new quote), "owned", or "confirming" (with the page that waits for it).
 */
export async function POST(request: NextRequest) {
  const account = await currentAccount();
  if (!account) return reply({ reason: "login" }, 401);
  const body = await jsonBody(request);
  if (body instanceof NextResponse) return body;
  const { exams, country, totalCents, startNow } = body;
  const company = companyFrom(body.company);
  if (!isExams(exams) || typeof country !== "string" || typeof totalCents !== "number" || startNow !== true || company === undefined) return badRequest();
  // No payment company is chosen, so nobody can pay on a real site.
  if (!hasSample()) return reply({ reason: "closed" }, 503);

  const started = startOrder(account, { exams, country, company, totalCents, isSample: body.sample === true });
  if ("refused" in started) {
    if (started.refused === "unknown") return badRequest();
    if (started.refused === "total") return reply({ reason: "total", quote: started.quote }, 409);
    if (started.refused === "confirming") return reply({ reason: "confirming", url: `/checkout/done?order=${started.order.id}` }, 409);
    return reply({ reason: "owned" }, 409);
  }
  return reply({ url: `/checkout/sample-payment/${started.order.id}` }, 201);
}
