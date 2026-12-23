// Every value the legal pages print, built from the configs the product itself runs on. No file reads, so tests load it.
import { numberWord } from "@/components/trustpages/logic";
import { LEGAL } from "@/config/legal";
import { PRICING } from "@/config/pricing";
import { REFUNDS } from "@/config/refunds";
import { SITE } from "@/config/site";

if (PRICING.renews) throw new Error("src/config/pricing.ts: renews is true, but /terms promises nothing renews. Rewrite #access first.");

const supportEmail = `[${SITE.supportEmail}](mailto:${SITE.supportEmail})`;

/** The #cookies sentence follows the banner switch, so the page can't claim "no banner" once one is needed. */
export const COOKIE_SENTENCE = LEGAL.cookieBanner.required
  ? "We ask before setting any cookie that isn't needed for sign-in or guest progress."
  : "We use only the storage the site needs to work: sign-in, guest progress and a few choices you make. No advertising or tracking cookies, so there is no cookie banner.";

export const PRIVACY_VALUES: Record<string, string | number> = {
  supportEmail,
  cookieSentence: COOKIE_SENTENCE,
};

export const TERMS_VALUES: Record<string, string | number> = {
  supportEmail,
  accessMonths: PRICING.accessMonths,
  refundDays: REFUNDS.windowDays,
  refundMocks: numberWord(REFUNDS.mockLimit),
};

/** Fixed words the components print. Here, not in the components, so the review hash covers them. */
export const PAGE_TEXT = {
  collect: { caption: "What we collect, why, and for how long", columns: ["Data", "Why", "How long"] },
  processors: { caption: "Companies that process data for us", columns: ["Company", "Role", "Where data is stored"], beingChosen: "Being chosen" },
  storage: { caption: "Cookies and browser storage the site uses", columns: ["Name", "Where", "Why", "How long"] },
  events: { open: "See the full list", close: "Hide the list", collects: "Collects:" },
  access: { access: "Access", months: `${PRICING.accessMonths} months from payment`, renewal: "Renewal", none: "None. One payment, no subscription." },
  liabilityOpen: "Liability wording:",
};

/** One row of "What we collect and why". A null `howLong` (or `server.howLong`) is a "To confirm" chip. */
export type CollectRow = {
  data: string;
  dataSub?: string;
  why: string;
  howLong: string | null;
  howLongName?: string;
  /** A second line for what our server keeps, when that differs from the device. */
  server?: { howLong: string | null; name: string };
  /** The usage-events row: it carries the "See the full list" disclosure. */
  isEvents?: boolean;
};

const WHILE_ACCOUNT = "While you have an account";

export const COLLECT: CollectRow[] = [
  {
    data: "Guest progress",
    dataSub: "On your device, and on our server under an anonymous id",
    why: "To continue your check and build your plan",
    howLong: `On your device: ${LEGAL.retention.guestProgressDays} days after your last answer`,
    server: { howLong: LEGAL.retention.guestOnServer, name: "Guest data on our server" },
  },
  { data: "Email", why: "Sign-in and the messages you choose", howLong: WHILE_ACCOUNT },
  {
    data: "Email for an exam opening",
    dataSub: "Optional, when you vote for the next exam",
    why: "One email when that exam opens",
    howLong: LEGAL.retention.examOpeningEmails,
    howLongName: "Exam opening email retention",
  },
  { data: "Answers, plan and results", why: "The product itself", howLong: WHILE_ACCOUNT },
  { data: "Payment details", why: "Handled by the payment provider. We keep only the receipt.", howLong: "As tax law requires" },
  { data: "Contact messages", why: "To reply to you", howLong: LEGAL.retention.contactMessages, howLongName: "Contact message retention" },
  {
    data: "Question reports",
    dataSub: "Your email too, if you leave one",
    why: "To check the question and tell you what we found",
    howLong: LEGAL.retention.questionReports,
    howLongName: "Question report retention",
  },
  {
    data: "Error reports",
    dataSub: "What failed, the page and your browser type. No name, email or answers",
    why: "To find and fix what went wrong",
    howLong: LEGAL.retention.errorReports,
    howLongName: "Error report retention",
  },
  {
    data: "Usage events",
    dataSub: "First-party only, no advertising",
    why: "To see if the product works",
    howLong: LEGAL.retention.usageEvents,
    howLongName: "Usage event retention",
    isEvents: true,
  },
];
