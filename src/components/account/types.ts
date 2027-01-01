import type { MinutesByDay } from "@/components/plan/logic";
import type { TextSize } from "@/components/look/lookSettings";
import type { ExtraTime } from "@/mocks/mock-exam/logic";

export type Settings = { extraTime: ExtraTime; textSize: TextSize; lessMovement: boolean };

/** The plan as the change dialogs need it. */
export type PlanInfo = {
  /** Null: "No date yet", and the plan works towards `workingTowards`. */
  examDate: string | null;
  workingTowards: string | null;
  minutes: MinutesByDay;
  timeZone: string;
};

/** One exam of one receipt: each is bought, counted and refunded on its own. */
export type RefundFacts = {
  receipt: string;
  exam: { slug: string; name: string };
  cents: number;
  currency: string;
  paidOn: string;
  mocksStarted: number;
  isRequested: boolean;
};

export type AccountFacts = {
  email: string;
  /** The address that was sent a link and hasn't been confirmed yet. */
  newEmail: string | null;
  exam: { slug: string; name: string };
  /** In the learner's time zone. */
  today: string;
  plan: PlanInfo | null;
  settings: Settings;
  /** The last paid access of each exam, ended or not. */
  access: { exam: string; until: string }[];
  receipts: { id: string; date: string; totalCents: number; currency: string }[];
  /** An open exam that this learner can still buy. */
  hasMoreExams: boolean;
  /** The exams a refund could be about, newest purchase first. */
  refunds: RefundFacts[];
  /** The sample that is shown, on a development server only. */
  sample: string | null;
};

export type RefundView = {
  receipt: string;
  exam: { slug: string; name: string };
  /** "open": possible. "closed": not any more, with the reason. "requested": asked for already. */
  state: "open" | "closed" | "requested";
  /** On the page. */
  line: string;
  note: string | null;
  /** In the dialog. */
  verdict: string;
  facts: string;
  money: string;
  /** Whether the row has to say which exam it is about. */
  isNamed: boolean;
};

export type AccessView = { value: string; note: string };

export type AccountView = {
  email: string;
  newEmail: string | null;
  exam: { slug: string; name: string };
  today: string;
  plan: (PlanInfo & { date: string; dateNote: string | null; studyDays: string; isOver: boolean }) | null;
  settings: Settings;
  isFree: boolean;
  access: AccessView[];
  receipts: { id: string; date: string; money: string }[];
  hasMoreExams: boolean;
  refunds: RefundView[];
  sample: string | null;
};
