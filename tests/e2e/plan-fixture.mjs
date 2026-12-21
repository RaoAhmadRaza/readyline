// Screen 8 e2e helpers: a guest with a finished check and a plan built through the real POST /api/plan,
// stored on the device the way plan setup stores it. Times follow the brief's reference fixture.
import { CHECK_KEY, finishedSession, SLUG } from "./check-fixture.mjs";

export { SLUG };
export const WEEK = { mon: 45, tue: 45, wed: 0, thu: 45, fri: 30, sat: 120, sun: 120 };
export const TIME_ZONE = "Asia/Karachi";

/** "YYYY-MM-DD" today in the fixture's time zone, plus `days`. */
export function dateFromToday(days) {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(Date.now());
  const [y, m, d] = today.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/**
 * Seeds the check, builds the plan on the server and saves it on the device. Returns the plan's URL.
 * `createdAt` lets a test age the device copy; `today` asks the server to build from another day (it accepts ±1).
 */
export async function seedPlan(page, base, { minutes = WEEK, examDate = dateFromToday(34), check = finishedSession() } = {}) {
  await page.goto(`${base}/exams/${SLUG}`, { waitUntil: "domcontentloaded" });
  return page.evaluate(
    async ({ checkKey, check, slug, minutes, examDate, timeZone }) => {
      localStorage.setItem(checkKey, JSON.stringify(check));
      const today = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(Date.now());
      const body = { exam: slug, checkSessionId: check.id, check, examDate, minutesByWeekday: minutes, timeZone, today };
      const response = await fetch("/api/plan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const { planId, planUrl } = await response.json();
      const inputs = { examDate, noDate: examDate === null, minutes, timeZone };
      localStorage.setItem(`rl:plan:${slug}`, JSON.stringify({ ...inputs, planId, planUrl, checkSessionId: check.id, savedToAccount: false, saved: false, createdAt: new Date().toISOString() }));
      localStorage.setItem(`rl:plan-draft:${slug}`, JSON.stringify(inputs));
      return planUrl;
    },
    { checkKey: CHECK_KEY, check, slug: SLUG, minutes, examDate, timeZone: TIME_ZONE },
  );
}
