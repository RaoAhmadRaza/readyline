import { NextResponse, type NextRequest } from "next/server";
import { accountForSession, resolvePlanChoice, SESSION_COOKIE, type PlanChoice } from "@/mocks/auth";

const CHOICES: readonly PlanChoice[] = ["replace", "keep"];
const isChoice = (value: unknown): value is PlanChoice => CHOICES.includes(value as PlanChoice);

const redirectTo = (request: NextRequest, path: string) => {
  const response = NextResponse.redirect(new URL(path, request.url), 303);
  response.headers.set("Cache-Control", "no-store");
  return response;
};

async function readForm(request: NextRequest) {
  try {
    const form = await request.formData();
    const exam = form.get("exam");
    return { choice: form.get("choice"), exam: typeof exam === "string" && exam !== "" ? exam : null };
  } catch {
    return null;
  }
}

/** The replace-plan form: choice=replace|keep, exam (optional without JS: the first waiting exam). */
export async function POST(request: NextRequest) {
  const form = await readForm(request);
  const account = accountForSession(request.cookies.get(SESSION_COOKIE)?.value);
  if (!form || !isChoice(form.choice) || !account) return redirectTo(request, "/home");
  const resolved = resolvePlanChoice(account.id, form.exam, form.choice);
  if (!resolved) return redirectTo(request, "/home");
  if (resolved.nextExam) return redirectTo(request, `/auth/replace-plan?exam=${encodeURIComponent(resolved.nextExam)}`);
  return redirectTo(request, "/home?migrated=1#plan");
}
