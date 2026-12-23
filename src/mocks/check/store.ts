// Mock check backend: sessions in memory, behind the same calls a database would answer. Server only.
import "server-only";
import { randomUUID } from "node:crypto";
import type { CheckAnswer, CheckSession } from "@/components/check/types";
import type { CheckBody, QuestionPublic } from "@/components/question/types";
import { forgetLatestSession, saveLatestSession } from "@/data/checks/sessionStore";
import { score } from "@/mocks/verdict";
import { bankItem, checkItems, drafts, SECTION_WEIGHTS, toAnswerKey, toPublic } from "./bank";
import { answerSlots, arrangeOptions, CHECK_LENGTH, parseSessionId, pickVersion, seededRandom, sessionIdFor, topSection, type Version } from "./logic";

// ponytail: one process's memory, lost on restart. Swap for Supabase tables (sessions, answers) behind these functions.
type Store = { sessions: Map<string, CheckSession> };
const globalStore = globalThis as typeof globalThis & { __rlCheckStore?: Store };
// Route handlers can be bundled separately; one object on globalThis keeps them on the same data.
const store = (globalStore.__rlCheckStore ??= { sessions: new Map() });

const draftCount = drafts().length;
if (draftCount > 0) console.warn(`[check] ${draftCount} check questions are drafts (draft: true). Replace or approve them before launch.`);

const orderFor = (exam: string, version: Version) => checkItems(exam, version)?.map((item) => item.id);

/** Keeps a session, also where the result page and the plan look for this guest's latest one. */
function save(session: CheckSession) {
  store.sessions.set(session.id, session);
  saveLatestSession(session.guestId, session.exam, session);
}

/** "Start over": drops an unfinished check. A finished one stays, so a retake still gets the other version. */
export function abandon(id: string, guestId: string | null) {
  const session = store.sessions.get(id);
  if (!guestId || session?.guestId !== guestId || session.status === "finished") return;
  store.sessions.delete(id);
  forgetLatestSession(guestId, session.exam);
}

/** Resumes this guest's latest session for the exam, or makes a new one when asked to retake or start over. */
export function startSession(exam: string, guestId: string, mode: "resume" | "retake" | "restart"): CheckSession | null {
  if (!checkItems(exam, "A")) return null;
  const mine = [...store.sessions.values()].filter((session) => session.guestId === guestId && session.exam === exam);
  const latest = mine.at(-1);
  if (mode === "resume" && latest) return latest;
  if (mode === "restart" && latest?.status === "in_progress") store.sessions.delete(latest.id);

  const finished = mine.filter((session) => session.status === "finished").map((session) => session.version);
  const { version, repeatOfVersion } = pickVersion(finished);
  const session: CheckSession = {
    id: sessionIdFor(exam, version, randomUUID()),
    exam,
    version,
    guestId,
    order: orderFor(exam, version)!,
    current: 0,
    answers: {},
    status: "in_progress",
    ...(repeatOfVersion ? { repeatOfVersion } : {}),
  };
  store.sessions.set(session.id, session);
  return session;
}

/** This guest's session, or one rebuilt from its id after a restart (answers are lost, the questions are not). */
export function getSession(id: string, guestId: string | null): CheckSession | null {
  if (!guestId) return null;
  const known = store.sessions.get(id);
  if (known) return known.guestId === guestId ? known : null;
  const parsed = parseSessionId(id);
  const order = parsed && orderFor(parsed.exam, parsed.version);
  if (!parsed || !order) return null;
  const rebuilt: CheckSession = { id, ...parsed, guestId, order, current: 0, answers: {}, status: "in_progress" };
  store.sessions.set(id, rebuilt);
  return rebuilt;
}

/** The question as this session sees it: options in its own order, right answers spread across letters. */
export function questionAt(session: CheckSession, index: number): QuestionPublic | null {
  const item = bankItem(session.order[index] ?? "");
  if (!item) return null;
  const slot = answerSlots(seededRandom(`${session.id}:slots`))[index];
  const question = toPublic(item);
  const key = toAnswerKey(item);
  return { ...question, options: arrangeOptions(question.options, key.correctOptionIds, slot, seededRandom(`${session.id}:${item.id}`)) };
}

export type AnswerInput = CheckBody & { questionId: string; timeMs: number };

/** Scores and saves one answer. A repeat (an offline retry) returns the stored result. */
export function answer(session: CheckSession, input: AnswerInput): CheckAnswer | { error: string; status: number } {
  const index = session.order.indexOf(input.questionId);
  if (index < 0) return { error: "That question isn't in this check.", status: 400 };
  if (session.status === "finished") return { error: "This check is finished.", status: 409 };
  const stored = session.answers[input.questionId];
  if (stored) return stored;

  const question = questionAt(session, index)!;
  const scored = score(question, toAnswerKey(bankItem(input.questionId)!), input);
  // In the order this learner saw the options: the review page letters them by it.
  const result = { ...scored, reasons: Object.fromEntries(question.options.map(({ id }) => [id, scored.reasons[id]])) };
  const saved: CheckAnswer = {
    selected: input.dontKnow ? [] : input.selected,
    dontKnow: input.dontKnow,
    correct: result.correct,
    result,
    timeMs: input.timeMs,
    at: new Date().toISOString(),
  };
  const answered = { ...session.answers, [input.questionId]: saved };
  save({ ...session, answers: answered, current: Math.max(session.current, Object.keys(answered).length - 1) });
  return saved;
}

export function finish(session: CheckSession) {
  const answers = session.order.map((id) => session.answers[id]);
  if (answers.some((entry) => !entry) || answers.length !== CHECK_LENGTH) return null;
  save({ ...session, status: "finished", current: CHECK_LENGTH - 1 });
  const marks = session.order.map((id) => ({ section: bankItem(id)!.sectionName, correct: session.answers[id].correct }));
  return {
    resultUrl: `/exams/${session.exam}/check/result?session=${encodeURIComponent(session.id)}`,
    score: marks.filter((mark) => mark.correct).length,
    topSection: topSection(marks, SECTION_WEIGHTS[session.exam] ?? {}),
  };
}

/** Latest copy after answer() or finish() replaced it. */
export const reread = (id: string) => store.sessions.get(id)!;
