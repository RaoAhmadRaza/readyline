import { NextResponse, type NextRequest } from "next/server";
import { GUEST_COOKIE } from "@/data/checks/sessionStore";
import { MIGRATED } from "@/lib/afterLogin";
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
  // The plan came from another device: nothing here to clear.
  if (request.cookies.get(GUEST_COOKIE)?.value !== resolved.guestId) return redirectTo(request, "/home#plan");
  // Kept: only the answers moved, so home doesn't announce a plan.
  return redirectTo(request, `/home?${MIGRATED}=${form.choice === "keep" ? "check" : "1"}#plan`);
}
