// First-party usage events (spec §11). Nothing tracks yet; when it does, every name passed to track() must be here.
// No event may collect an email, a name or free text: a test checks the field names.

export type UsageEvent = { name: string; description: string; fields: string[] };

const ID = "anonymous id";

export const EVENTS: UsageEvent[] = [
  { name: "q1_answered", description: "Question 1 answered on an exam page", fields: [ID, "exam", "right or wrong"] },
  { name: "check_started", description: "The 10-question check started", fields: [ID, "exam"] },
  { name: "check_question_answered", description: "A check question answered", fields: [ID, "exam", "question number", "right or wrong"] },
  { name: "check_finished", description: "The check finished", fields: [ID, "exam", "score"] },
  { name: "result_viewed", description: "The check result opened", fields: [ID, "exam"] },
  { name: "plan_setup_done", description: "The plan setup finished", fields: [ID, "exam", "exam date given or not"] },
  { name: "plan_preview_viewed", description: "The plan preview opened", fields: [ID, "exam"] },
  { name: "account_offer_clicked", description: "The free account offer chosen", fields: [ID, "exam"] },
  { name: "report_opened", description: "The report form opened", fields: ["question or guide topic", "where it was opened"] },
  { name: "report_sent", description: "A question or guide topic reported", fields: ["question or guide topic", "reason picked", "where it was opened"] },
  { name: "guide_quick_check_answered", description: "A guide quick check answered", fields: [ID, "exam", "section", "right or wrong"] },
  { name: "not_found", description: "A page that isn't here was opened", fields: ["page pattern"] },
  { name: "error_shown", description: "An error page shown", fields: ["reference code", "page pattern"] },
  { name: "offline_shown", description: "The offline bar shown", fields: ["count only"] },
];
