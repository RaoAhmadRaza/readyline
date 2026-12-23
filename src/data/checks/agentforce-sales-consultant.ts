import type { CheckBank, CheckQuestion } from "./types";

const LIFECYCLE = "Sales lifecycle";
const CONSULTING = "Consulting and implementation strategies";
const PRACTICAL = "Practical application";
const DATA = "Data management";
const AI = "Predictive and generative AI";

const q = (n: number, ref: string, section: string, summary: string, text: string, options: [string, string, string, string]): CheckQuestion => ({
  id: `chk_sal_a${String(n).padStart(2, "0")}`,
  ref,
  version: "1",
  section,
  summary,
  text,
  mode: "single",
  options: options.map((option, i) => ({ id: `o${i + 1}`, text: option })),
  draft: true,
});

/** Version A, in check order: 2 Lifecycle · 3 Consulting · 2 Practical · 2 Data · 1 AI, sections mixed, an easier one first. All drafts. */
export const agentforceSalesConsultantCheck: CheckBank = {
  A: [
    q(1, "#SAL-0101", LIFECYCLE, "What an opportunity's stage sets", "A rep moves an opportunity to a new stage. Which value changes with it by default?", [
      "The probability",
      "The owner",
      "The account",
      "The currency",
    ]),
    q(2, "#SAL-0201", CONSULTING, "Discovery before configuration", "A sales VP asks for Agentforce to 'fix forecasting'. What should the consultant do first?", [
      "Find out how forecasts are built today, and by whom",
      "Turn on every forecasting feature",
      "Build a custom forecast object",
      "Import last year's opportunities",
    ]),
    q(3, "#SAL-0301", PRACTICAL, "Routing web leads by region", "New web leads should reach the rep for their region without code. What does that?", [
      "Lead assignment rules",
      "A validation rule",
      "A report subscription",
      "A page layout",
    ]),
    q(4, "#SAL-0401", DATA, "Stopping duplicate contacts at entry", "Reps keep creating the same contact twice. What stops that when the record is saved?", [
      "Matching and duplicate rules",
      "Field history tracking",
      "A list view",
      "A sharing rule",
    ]),
    q(5, "#SAL-0202", CONSULTING, "Checking adoption after go-live", "After go-live, how should the consultant check the new process is being used?", [
      "Track the adoption measures agreed with the business",
      "Ask one rep how it feels",
      "Count the fields that were created",
      "Wait for the renewal conversation",
    ]),
    q(6, "#SAL-0102", LIFECYCLE, "Where a deal stands before proposal", "A rep has confirmed the budget and who signs, and now writes up pricing and scope. What comes next in most sales processes?", [
      "Presenting the proposal",
      "Prospecting",
      "Lead capture",
      "Renewal",
    ]),
    q(7, "#SAL-0501", AI, "Grounding an agent in CRM data", "Why ground an Agentforce agent's answers in the org's own records?", [
      "So answers reflect the customer's actual data",
      "So it responds faster",
      "So it needs no permissions",
      "So reports are no longer needed",
    ]),
    q(8, "#SAL-0302", PRACTICAL, "Prices on opportunity products", "A rep adds products to an opportunity but sees no prices. What is missing?", [
      "A price book with entries for those products",
      "A sales territory",
      "A lead source",
      "A forecast category",
    ]),
    q(9, "#SAL-0203", CONSULTING, "Prioritising a long wish list", "The client lists 40 wishes for phase one. What helps most?", [
      "Rank them by business value and effort with the stakeholders",
      "Build all 40 in phase one",
      "Start with the easiest ones",
      "Let IT choose",
    ]),
    q(10, "#SAL-0402", DATA, "A small one-off account import", "An admin needs a one-off import of 500 accounts, without installing anything. Which tool fits?", [
      "The Data Import Wizard",
      "A scheduled flow",
      "A report",
      "Manual entry by reps",
    ]),
  ],
};
