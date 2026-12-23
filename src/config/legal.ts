// The legal pages' undecided facts. null = not decided: a "To confirm" chip before launch, a failed launch build after.
import { GUEST_TTL_DAYS } from "./guest";

type Open<T = string> = T | null;

export type LegalConfig = {
  company: { legalName: Open; address: Open };
  /** The lawyer's sign-off. The launch build checks the text hasn't changed since reviewedOn (YYYY-MM-DD). */
  review: { reviewedBy: Open; reviewedOn: Open };
  /** The spec proposes 16. */
  minimumAge: Open<number>;
  governingLaw: Open;
  /** How fast we answer a download, correct or delete request, e.g. "30 days". */
  rightsReplyTime: Open;
  /** From the payment provider decision: how tax is shown and charged. One sentence. */
  taxHandling: Open;
  /** The lawyer's wording for the Liability section. */
  liability: Open;
  retention: { guestProgressDays: number; guestOnServer: Open; examOpeningEmails: Open; contactMessages: Open; questionReports: Open; errorReports: Open; usageEvents: Open };
  /** Only strictly needed storage today, so no banner. The build fails if an analytics or marketing key appears. */
  cookieBanner: { required: boolean; markets: string[] };
};

export const LEGAL: LegalConfig = {
  company: { legalName: null, address: null },
  review: { reviewedBy: null, reviewedOn: null },
  minimumAge: null,
  governingLaw: null,
  rightsReplyTime: null,
  taxHandling: null,
  liability: null,
  retention: { guestProgressDays: GUEST_TTL_DAYS, guestOnServer: null, examOpeningEmails: null, contactMessages: null, questionReports: null, errorReports: null, usageEvents: null },
  cookieBanner: { required: false, markets: [] },
};

/** The name each open value goes by on the page and on /dev/legal-todo. */
export const LEGAL_NAMES: Record<string, string> = {
  "company.legalName": "Company legal name",
  "company.address": "Registered address",
  "review.reviewedBy": "Lawyer who reviewed",
  "review.reviewedOn": "Review date",
  minimumAge: "Minimum age",
  governingLaw: "Governing law",
  rightsReplyTime: "Reply time for data requests",
  taxHandling: "Tax handling",
  liability: "Liability wording",
  "retention.guestOnServer": "Guest data on our server",
  "retention.examOpeningEmails": "Exam opening email retention",
  "retention.contactMessages": "Contact message retention",
  "retention.questionReports": "Question report retention",
  "retention.errorReports": "Error report retention",
  "retention.usageEvents": "Usage event retention",
};
