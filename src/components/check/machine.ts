// The check runner's rules, kept pure so node:test can load them (type-only imports through "@/").
import type { QuestionPublic } from "@/components/question/types";
import type { CheckAnswer, CheckSession, PendingAnswer } from "./types";

export const CHECK_LENGTH = 10;

/** loading → answering → checking → checked → (advancing → answering) … → finishing. "start" is the retake card. */
export type RunnerPhase = "loading" | "start" | "answering" | "checking" | "checked" | "advancing" | "finishing" | "loadError";

export type RunnerState = {
  phase: RunnerPhase;
  session: CheckSession | null;
  /** The question on screen (0-based). Can be behind `session.current` when the learner went back. */
  view: number;
  /** Where an "advancing" swap is going. */
  target: number;
  direction: 1 | -1;
  questions: Record<number, QuestionPublic>;
  /** A check is waiting for the connection. */
  isOffline: boolean;
  /** Set by the first move between questions: cards animate in from then on, not on first load. */
  hasMoved: boolean;
};

export const INITIAL_RUNNER: RunnerState = {
  phase: "loading",
  session: null,
  view: 0,
  target: 0,
  direction: 1,
  questions: {},
  isOffline: false,
  hasMoved: false,
};

export type RunnerAction =
  | { type: "ready"; session: CheckSession; view: number; showStart: boolean }
  | { type: "begin" }
  | { type: "loaded"; index: number; question: QuestionPublic }
  | { type: "loadFailed" }
  | { type: "retry" }
  | { type: "check" }
  | { type: "waiting"; isOffline: boolean }
  | { type: "checked"; questionId: string; answer: CheckAnswer }
  | { type: "checkFailed" }
  | { type: "go"; to: number }
  | { type: "arrive" }
  | { type: "finish" }
  | { type: "finishFailed" };

export const answerAt = (session: CheckSession, index: number) => session.answers[session.order[index]];
export const answeredCount = (session: CheckSession) => session.order.filter((id) => session.answers[id]).length;

/** Questions the learner moved on from are shown as they were checked, and can't change. */
export const isReadOnly = (session: CheckSession, index: number) => index < session.current;

/** The first question without an answer: where "Continue" goes. With all ten answered, the tenth, which offers the result. */
function nextUnanswered(session: CheckSession): number {
  const index = session.order.findIndex((id) => !session.answers[id]);
  return index < 0 ? CHECK_LENGTH - 1 : index;
}

/** Never past the next unanswered question. Missing or unreadable (no ?q=) means that question. */
export function clampView(session: CheckSession, requested: number): number {
  const next = nextUnanswered(session);
  return Number.isInteger(requested) && requested >= 0 && requested <= next ? requested : next;
}

/** Answered (moved on from) navy, current sky, upcoming pale blue. Never right or wrong. */
export function segmentState(session: CheckSession, index: number): "answered" | "current" | "upcoming" {
  if (index < session.current) return "answered";
  return index === session.current ? "current" : "upcoming";
}

/** Which phase the question on screen is in, once it's loaded. */
function settle(state: RunnerState, view = state.view): RunnerState {
  const { session } = state;
  if (!session || !state.questions[view]) return { ...state, view, phase: "loading" };
  return { ...state, view, phase: answerAt(session, view) ? "checked" : "answering", isOffline: false };
}

export function runnerReducer(state: RunnerState, action: RunnerAction): RunnerState {
  switch (action.type) {
    case "ready": {
      // Another session (a retake, or the other tab started over): its questions differ.
      const questions = state.session?.id === action.session.id ? state.questions : {};
      // Opening the question after the one they left counts as moving on from it.
      const session = { ...action.session, current: Math.max(action.session.current, action.view) };
      const next = { ...state, session, target: action.view, questions };
      return action.showStart ? { ...next, view: action.view, phase: "start" } : settle(next, action.view);
    }
    case "begin":
      return state.phase === "start" ? settle(state) : state;
    case "loaded": {
      const next = { ...state, questions: { ...state.questions, [action.index]: action.question } };
      return action.index === state.view && (state.phase === "loading" || state.phase === "loadError") ? settle(next) : next;
    }
    case "loadFailed":
      return state.phase === "loading" ? { ...state, phase: "loadError" } : state;
    case "retry":
      return state.phase === "loadError" ? { ...state, phase: "loading" } : state;
    case "check":
      return state.phase === "answering" ? { ...state, phase: "checking" } : state;
    case "waiting":
      return state.phase === "checking" ? { ...state, isOffline: action.isOffline } : state;
    case "checked": {
      if (!state.session) return state;
      const session = { ...state.session, answers: { ...state.session.answers, [action.questionId]: action.answer } };
      return { ...state, session, phase: "checked", isOffline: false };
    }
    case "checkFailed":
      return state.phase === "checking" ? { ...state, phase: "answering", isOffline: false } : state;
    case "go": {
      const { session } = state;
      if (!session || action.to === state.view || action.to < 0 || action.to >= CHECK_LENGTH) return state;
      // Moving on from the question they reached needs it checked; going further than that is never allowed.
      const isMovingOn = action.to === session.current + 1;
      if (action.to > session.current && !(isMovingOn && answerAt(session, session.current))) return state;
      return {
        ...state,
        session: isMovingOn ? { ...session, current: action.to } : session,
        phase: "advancing",
        hasMoved: true,
        target: action.to,
        direction: action.to > state.view ? 1 : -1,
      };
    }
    case "arrive":
      return state.phase === "advancing" ? settle(state, state.target) : state;
    case "finish":
      return state.phase === "checked" && state.session && answeredCount(state.session) === CHECK_LENGTH
        ? { ...state, phase: "finishing" }
        : state;
    case "finishFailed":
      return state.phase === "finishing" ? { ...state, phase: "checked" } : state;
  }
}

// ---------- Time on question: from the card being shown to Check, paused while the tab is hidden.

export type Watch = { elapsed: number; since: number | null };
export const startWatch = (now: number): Watch => ({ elapsed: 0, since: now });
export const pauseWatch = (watch: Watch, now: number): Watch =>
  watch.since === null ? watch : { elapsed: watch.elapsed + (now - watch.since), since: null };
export const resumeWatch = (watch: Watch, now: number): Watch => (watch.since === null ? { ...watch, since: now } : watch);
export const readWatch = (watch: Watch, now: number) => watch.elapsed + (watch.since === null ? 0 : now - watch.since);

/** What the exam page and the exams list read from `rl:exam:<slug>`. */
export function summaryOf(session: CheckSession, score?: number, topSection?: string) {
  return {
    status: session.status,
    answered: answeredCount(session),
    ...(score !== undefined ? { score } : {}),
    ...(topSection ? { topSection } : {}),
  };
}

/** Stored data is untrusted: anything that isn't a whole session for this exam counts as nothing saved. */
export function parseMirror(data: unknown, exam: string): CheckSession | null {
  const session = data as CheckSession | null;
  const isValid =
    typeof session === "object" &&
    session !== null &&
    typeof session.id === "string" &&
    session.exam === exam &&
    (session.version === "A" || session.version === "B") &&
    Array.isArray(session.order) &&
    session.order.length === CHECK_LENGTH &&
    session.order.every((id) => typeof id === "string") &&
    Number.isInteger(session.current) &&
    session.current >= 0 &&
    session.current < CHECK_LENGTH &&
    typeof session.answers === "object" &&
    session.answers !== null &&
    (session.status === "in_progress" || session.status === "finished");
  return isValid ? session : null;
}

/** The unconfirmed answer kept beside the session. Untrusted too, and over once the session holds that answer. */
export function parsePending(data: unknown, session: CheckSession): PendingAnswer | null {
  const pending = (data as { pending?: Partial<PendingAnswer> | null } | null)?.pending;
  const { questionId, selected, dontKnow, timeMs } = pending ?? {};
  const isValid =
    (data as CheckSession | null)?.id === session.id &&
    typeof questionId === "string" &&
    session.order.includes(questionId) &&
    !session.answers[questionId] &&
    Array.isArray(selected) &&
    selected.every((id) => typeof id === "string") &&
    typeof dontKnow === "boolean" &&
    typeof timeMs === "number";
  return isValid ? { questionId, selected, dontKnow, timeMs } : null;
}
