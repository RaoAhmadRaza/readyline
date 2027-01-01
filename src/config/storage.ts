// Everything the site keeps in the browser. The privacy page renders it; a test scans the code for keys missing here.
import { GUEST_TTL_DAYS } from "./guest";

/** necessary/functional need no consent; analytics or marketing need the cookie banner (see LEGAL.cookieBanner). */
export type StoragePurpose = "necessary" | "functional" | "analytics" | "marketing";

export type StorageEntry = {
  /** The exact key, with {exam} or {session} where the code adds one. */
  key: string;
  where: "Cookie" | "localStorage" | "sessionStorage";
  purpose: StoragePurpose;
  why: string;
  lifetime: string;
  /** A development stand-in: the launch build fails while one is listed. */
  isDevOnly?: true;
};

const progress = `${GUEST_TTL_DAYS} days after your last answer`;
const UNTIL_CLEARED = "Until you clear site data";
const TAB = "Until you close the tab";

export const STORAGE: StorageEntry[] = [
  { key: "rl_session", where: "Cookie", purpose: "necessary", why: "Keeps you signed in", lifetime: "30 days" },
  { key: "rl_signed_in", where: "Cookie", purpose: "necessary", why: "Shows the right menu while a page loads. It says only that you're signed in", lifetime: "30 days" },
  { key: "rl_exam", where: "Cookie", purpose: "functional", why: "The exam you chose in the menu", lifetime: "1 year" },
  { key: "rl_home_closed", where: "Cookie", purpose: "functional", why: "The last notice you closed on your home screen, so it stays closed", lifetime: "90 days" },
  { key: "rl_guest", where: "Cookie", purpose: "necessary", why: "An anonymous id that links a guest's check to our server and spots repeat reports", lifetime: "1 year" },
  { key: "rl:check:{exam}", where: "localStorage", purpose: "necessary", why: "Your check, so you can continue it", lifetime: progress },
  { key: "rl:check:abandon-queue", where: "localStorage", purpose: "necessary", why: "Checks you left while offline, to close them on our server", lifetime: "Until sent" },
  { key: "rl:check-lock:{exam}", where: "localStorage", purpose: "necessary", why: "Stops one check running in two tabs", lifetime: UNTIL_CLEARED },
  { key: "rl:practice:{set}", where: "localStorage", purpose: "necessary", why: "Your place and answers in a practice set, so none is lost", lifetime: "Until the set is finished" },
  { key: "rl:practice-lock:{set}", where: "localStorage", purpose: "necessary", why: "Stops one practice set running in two tabs", lifetime: UNTIL_CLEARED },
  { key: "rl:mock-exam:{attempt}", where: "localStorage", purpose: "necessary", why: "Your answers in a running mock, so none is lost", lifetime: "Until the mock is finished" },
  { key: "rl:mock-exam-lock:{attempt}", where: "localStorage", purpose: "necessary", why: "Stops one mock running in two tabs", lifetime: "Until the tab closes" },
  { key: "rl:exam:{exam}", where: "localStorage", purpose: "necessary", why: "Your progress on the exam page", lifetime: UNTIL_CLEARED },
  { key: "rl:guest", where: "localStorage", purpose: "necessary", why: "The same anonymous guest id, for this device", lifetime: UNTIL_CLEARED },
  { key: "rl:probe", where: "localStorage", purpose: "necessary", why: "Tests that storage works", lifetime: "Removed at once" },
  { key: "rl:plan:{exam}", where: "localStorage", purpose: "necessary", why: "Your study plan", lifetime: progress },
  { key: "rl:plan-draft:{exam}", where: "localStorage", purpose: "necessary", why: "Plan answers you haven't finished", lifetime: progress },
  { key: "rl:practice-choices:{exam}", where: "localStorage", purpose: "functional", why: "Your practice section, size and mode choices", lifetime: UNTIL_CLEARED },
  { key: "rl:plan-ticks:{exam}", where: "localStorage", purpose: "necessary", why: "Ticks on your plan waiting to be sent", lifetime: "Until sent" },
  { key: "rl:look", where: "localStorage", purpose: "functional", why: "Your text size and movement choices, so the study guide opens with them", lifetime: UNTIL_CLEARED },
  { key: "rl:guide-checks:{exam}", where: "localStorage", purpose: "functional", why: "Which guide quick checks you got right", lifetime: UNTIL_CLEARED },
  { key: "rl:guide-answers:{exam}", where: "localStorage", purpose: "functional", why: "Your answers to guide quick checks", lifetime: UNTIL_CLEARED },
  { key: "rl:contact-sends", where: "localStorage", purpose: "necessary", why: "Limits contact messages from this device", lifetime: "1 hour" },
  { key: "rl:report-queue", where: "localStorage", purpose: "necessary", why: "Reports waiting to be sent", lifetime: "Until sent" },
  { key: "rl:reported", where: "localStorage", purpose: "functional", why: "Marks what you've already reported", lifetime: "30 days" },
  { key: "rl:report-sends", where: "localStorage", purpose: "necessary", why: "Limits reports from this device", lifetime: "1 hour" },
  { key: "rl:mock-session", where: "localStorage", purpose: "necessary", why: "Test stand-in for sign-in, removed before launch", lifetime: UNTIL_CLEARED, isDevOnly: true },
  { key: "readyline:cart", where: "localStorage", purpose: "functional", why: "Your cart", lifetime: UNTIL_CLEARED },
  { key: "readyline:vote", where: "localStorage", purpose: "functional", why: "Your vote for the next exam", lifetime: UNTIL_CLEARED },
  { key: "readyline:vote-email", where: "localStorage", purpose: "functional", why: "Remembers you left an email for the vote result", lifetime: UNTIL_CLEARED },
  { key: "rl:mock-result-seen:{attempt}", where: "localStorage", purpose: "functional", why: "Plays a mock result's animation once", lifetime: UNTIL_CLEARED },
  { key: "rl:banner-dismissed:{exam}", where: "sessionStorage", purpose: "functional", why: "Hides the continue banner you closed", lifetime: TAB },
  { key: "rl:home-done", where: "sessionStorage", purpose: "functional", why: "Plays the tick once when you finish a task", lifetime: TAB },
  { key: "rl:result-intro-seen:{session}", where: "sessionStorage", purpose: "functional", why: "Plays the result intro once", lifetime: TAB },
];
