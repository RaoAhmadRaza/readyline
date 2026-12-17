/** Sample data for the product tour. One learner, so every number here has to agree with the others. */

export const EXAM_HREF = "/exams/b2c-commerce-developer";

export const demoSteps = [
  { id: "check", number: "01", name: "Check", shortName: "Check", header: "10-QUESTION CHECK" },
  { id: "plan", number: "02", name: "Plan", shortName: "Plan", header: "YOUR PLAN" },
  { id: "drill", number: "03", name: "Drill", shortName: "Drill", header: "DRILL · APPLICATION DEVELOPMENT" },
  { id: "reviews", number: "04", name: "Clear misses", shortName: "Clear", header: "REVIEWS" },
  { id: "mock", number: "05", name: "Mock", shortName: "Mock", header: "MOCK 2" },
  { id: "verdict", number: "06", name: "Verdict", shortName: "Verdict", header: "MOCK 2" },
] as const;

export const LAST_STEP = demoSteps.length - 1;

/* ---------- Scores and the ready rules ---------- */

export const MOCK_QUESTIONS = 60;
export const PASS_MARK = 39;
export const READY_LINE = 45;
/** No section may fall under this share, counted over both mocks together. */
export const SECTION_MINIMUM = 60;

export const mocks = [
  { label: "Mock 1", score: 46, date: "5 Dec" },
  { label: "Mock 2", score: 47, date: "12 Dec" },
] as const;

/** `correct` of `total` over both mocks; `atRisk` is the points ranking from the 10-question check. */
export const sections = [
  { id: "app", name: "Application development", correct: 52, total: 64, atRisk: 10 },
  { id: "data", name: "Data management", correct: 21, total: 28, atRisk: 3 },
  { id: "setup", name: "Setup", correct: 8, total: 14, atRisk: 4 },
  { id: "site", name: "Working with a site", correct: 12, total: 14, atRisk: 1 },
] as const;

export const percentOf = (correct: number, total: number) => Math.round((correct / total) * 100);

export const setup = sections[2];
export const setupPercent = (correct: number) => percentOf(correct, setup.total);
export const isSetupReady = (correct: number) => setupPercent(correct) >= SECTION_MINIMUM;

/** The "What if?" handle runs from half right to all right. */
export const SETUP_MIN = 7;
/** Setup is scored out of 14, so only these steps can really happen. Takes the nearest one to a position on the bar. */
export const nearestCorrect = (percent: number) =>
  Math.min(setup.total, Math.max(SETUP_MIN, Math.round((percent / 100) * setup.total)));

export const byPointsAtRisk = [...sections].sort((a, b) => b.atRisk - a.atRisk);

/* ---------- 02 Plan ---------- */

export const EXAM_DATE = "2027-01-24";
export const PLAN_START = "2026-12-16";
const DAY_MS = 86_400_000;

export const DAYS_TO_GO = (Date.parse(EXAM_DATE) - Date.parse(PLAN_START)) / DAY_MS;

const REST_DAYS = [4, 10];
const TOPICS = ["App dev", "App dev", "Setup", "App dev", "", "App dev", "Data management", "App dev", "App dev", "Setup", "", "App dev", "Data management", "App dev"];

const weekday = new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "UTC" });

/** 14 days: a drill on every day but two, and reviews every second day. */
export const planDays = TOPICS.map((topic, i) => {
  const date = new Date(Date.parse(PLAN_START) + i * DAY_MS);
  const name = weekday.format(date);
  const day = date.getUTCDate();
  const isRest = REST_DAYS.includes(i);
  const hasReviews = i % 2 === 1;
  const minutes = name === "Sat" || name === "Sun" ? 90 : 45;
  const work = `${hasReviews ? "Drill + reviews" : "Drill"} · ${topic} · ${minutes} min`;
  return { name, day, isRest, hasReviews, tip: `${name} ${day} · ${isRest ? "Rest" : work}` };
});

/* ---------- 03 Drill ---------- */

export const SET_SIZES = [10, 20, 30] as const;
export const drill = {
  answered: 7,
  correct: 6,
  question: "Which method adds data after the base controller runs?",
  options: ["server.append", "server.prepend", "server.replace", "server.extend"],
  answer: "server.append",
} as const;

/* ---------- 04 Clear misses ---------- */

export const misses = [
  { question: "Cartridge path order", due: "Day 1" },
  { question: "isdecorate vs isinclude", due: "Day 3" },
  { question: "superModule lookup", due: "Day 7" },
  { question: "Page Designer regions", due: "Cleared" },
] as const;

/* ---------- 05 Mock ---------- */

export const SECONDS_LEFT = 72 * 60 + 40;
export const BLANK = [23, 41, 58];
export const FLAGGED = [8, 14, 27, 36, 52];
export const CURRENT_QUESTION = 41;

export const clockText = (seconds: number) =>
  [seconds / 3600, (seconds / 60) % 60, seconds % 60].map((part) => String(Math.floor(part)).padStart(2, "0")).join(":");

export const stateOf = (question: number) =>
  BLANK.includes(question) ? "blank" : FLAGGED.includes(question) ? "flagged" : "answered";

/** The next question in `list` after `current`, wrapping round to the first. */
export const nextIn = (list: number[], current: number) => list.find((question) => question > current) ?? list[0];
