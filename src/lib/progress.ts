/**
 * A guest's saved progress for one exam, read from this device only (screen 5, "Continue your check").
 *
 * Sources:
 * - `rl:check:<exam>`: the check (screen 4) mirrors its whole session here on every answer. The fields read here:
 *   `{ id, exam, order: string[10], answers: { [questionId]: { correct: boolean, at: ISO } }, status,
 *      startedAt: ISO, updatedQuestions?: number, topSection?: string, resultUrl?: string }`.
 * - `rl:plan:<exam>`: the plan screen (screen 7) will write `{ examDate: "YYYY-MM-DD", saved: boolean, createdAt: ISO }`.
 *
 * deriveProgress and bannerText are self-contained on purpose (no imports, nothing from module scope):
 * the exam page inlines their source into its pre-paint script, so the browser and React run the same rules.
 */

export type ExamProgress =
  | { kind: "none" }
  | {
      kind: "check_in_progress";
      exam: string;
      sessionId: string;
      answered: number;
      /** 1-based */
      next: number;
      startedAt: string;
      lastAnswerAt: string;
      updatedQuestions?: number;
    }
  | {
      kind: "check_finished";
      exam: string;
      sessionId: string;
      score: number;
      total: 10;
      topSection: string;
      resultUrl: string;
      lastAnswerAt: string;
    }
  | { kind: "plan_unsaved"; exam: string; examDate: string; planUrl: string; lastAnswerAt: string };

export type DerivedProgress = { progress: ExamProgress; expired: boolean };

/** Text and attributes for the banner. `text` keys match data-rl="…"; each attr is [selector, attribute, value or null to remove]. */
export type BannerFill = { text: Record<string, string>; attrs: [string, string, string | null][] };

/** Proposal from the spec: guest progress is kept for 30 days after the last answer. */
export const PROGRESS_TTL_DAYS = 30;

export const checkKey = (exam: string) => `rl:check:${exam}`;
export const planKey = (exam: string) => `rl:plan:${exam}`;
export const dismissKey = (exam: string) => `rl:banner-dismissed:${exam}`;

/** Pure. Priority: plan_unsaved > check_finished > check_in_progress > none. Malformed data counts as nothing saved. */
export function deriveProgress(
  exam: string,
  checkRaw: string | null,
  planRaw: string | null,
  now: number,
  ttlDays: number,
): DerivedProgress {
  const DAY = 86400000;
  const QUESTIONS = 10;
  const parse = (raw: string | null): Record<string, unknown> | null => {
    try {
      const value: unknown = JSON.parse(raw ?? "null");
      return typeof value === "object" && value !== null ? (value as Record<string, unknown>) : null;
    } catch {
      return null;
    }
  };
  const ms = (value: unknown) => (typeof value === "string" ? Date.parse(value) : NaN);
  const iso = (time: number) => new Date(time).toISOString();
  const none: DerivedProgress = { progress: { kind: "none" }, expired: false };

  const check = parse(checkRaw);
  const plan = parse(planRaw);
  let session: { id: string; answers: { correct: boolean; at: number }[]; started: number; last: number } | null = null;

  if (
    check &&
    check.exam === exam &&
    typeof check.id === "string" &&
    /^[\w-]{1,120}$/.test(check.id) &&
    Array.isArray(check.order) &&
    check.order.length === QUESTIONS &&
    typeof check.answers === "object" &&
    check.answers !== null
  ) {
    const stored = check.answers as Record<string, { correct?: unknown; at?: unknown } | undefined>;
    const answers: { correct: boolean; at: number }[] = [];
    // Answers can't skip ahead, so only the unbroken run from question 1 counts.
    for (const id of check.order) {
      const answer = stored[String(id)];
      if (!answer || typeof answer.correct !== "boolean" || Number.isNaN(ms(answer.at))) break;
      answers.push({ correct: answer.correct, at: ms(answer.at) });
    }
    const times = answers.map(({ at }) => at);
    const started = Number.isNaN(ms(check.startedAt)) ? Math.min(...times) : ms(check.startedAt);
    if (Number.isFinite(started)) session = { id: check.id, answers, started, last: Math.max(started, ...times) };
  }

  const planCreated = ms(plan?.createdAt);
  const hasPlan =
    !!plan && plan.saved !== true && typeof plan.examDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(plan.examDate);
  const last = Math.max(session ? session.last : -Infinity, hasPlan && !Number.isNaN(planCreated) ? planCreated : -Infinity);
  if (!Number.isFinite(last)) return none;
  if (now - last > ttlDays * DAY) return { progress: { kind: "none" }, expired: true };

  if (hasPlan) {
    return {
      progress: { kind: "plan_unsaved", exam, examDate: plan.examDate as string, planUrl: `/exams/${exam}/plan`, lastAnswerAt: iso(last) },
      expired: false,
    };
  }
  if (!session || !check) return none;

  const answered = session.answers.length;
  const lastAnswerAt = iso(session.last);
  if (check.status === "finished" && answered === QUESTIONS) {
    const top = check.topSection;
    const resultUrl = check.resultUrl;
    return {
      progress: {
        kind: "check_finished",
        exam,
        sessionId: session.id,
        score: session.answers.filter(({ correct }) => correct).length,
        total: QUESTIONS,
        topSection: typeof top === "string" && top.length <= 80 ? top : "",
        // Only a path inside this exam: stored data must never send the guest elsewhere.
        resultUrl:
          typeof resultUrl === "string" && resultUrl.startsWith(`/exams/${exam}/`) ? resultUrl : `/exams/${exam}/check/result`,
        lastAnswerAt,
      },
      expired: false,
    };
  }
  if (check.status !== "in_progress") return none;

  const updated = check.updatedQuestions;
  return {
    progress: {
      kind: "check_in_progress",
      exam,
      sessionId: session.id,
      answered,
      next: Math.min(answered + 1, QUESTIONS),
      startedAt: iso(session.started),
      lastAnswerAt,
      ...(Number.isInteger(updated) && (updated as number) > 0 && (updated as number) <= QUESTIONS
        ? { updatedQuestions: updated as number }
        : {}),
    },
    expired: false,
  };
}

/** Pure. Everything the banner shows for `progress`, in the visitor's own time zone. */
export function bannerText(progress: ExamProgress, now: number): BannerFill {
  const DAY = 86400000;
  const QUESTIONS = 10;
  const dayNumber = (date: Date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY;
  const today = dayNumber(new Date(now));

  if (progress.kind === "check_in_progress") {
    const started = new Date(progress.startedAt);
    const ago = new Intl.RelativeTimeFormat("en", { numeric: "auto" }).format(Math.min(dayNumber(started) - today, 0), "day");
    const exact = new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(started);
    const updated = progress.updatedQuestions ?? 0;
    const note =
      updated === 1 ? "One question was updated since you started." : `${updated} questions were updated since you started.`;
    const attrs: BannerFill["attrs"] = [
      ['[data-rl-href="continue"]', "href", `/exams/${progress.exam}/check?q=${progress.next}`],
      ["[data-rl-time]", "datetime", progress.startedAt],
      ["[data-rl-time]", "data-exact", exact],
      ["[data-rl-note]", "hidden", updated > 0 ? null : ""],
    ];
    for (let i = 1; i <= QUESTIONS; i++) {
      const state = i <= progress.answered ? "done" : i === progress.next ? "next" : "todo";
      attrs.push([`[data-rl-seg="${i}"]`, "data-s", state]);
    }
    return { text: { next: String(progress.next), ago, note }, attrs };
  }

  if (progress.kind === "check_finished") {
    return {
      text: { score: String(progress.score), top: progress.topSection },
      attrs: [
        ['[data-rl-href="result"]', "href", progress.resultUrl],
        ['[data-rl="top-line"]', "hidden", progress.topSection ? null : ""],
      ],
    };
  }

  if (progress.kind === "plan_unsaved") {
    const [year, month, day] = progress.examDate.split("-").map(Number);
    const left = Date.UTC(year, month - 1, day) / DAY - today;
    const date = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(
      Date.UTC(year, month - 1, day),
    );
    const line =
      left === 0
        ? "Exam is today."
        : left < 0
          ? `Exam on ${date}.`
          : `Exam on ${date} · ${left} ${left === 1 ? "day" : "days"} to go.`;
    return { text: { "plan-line": line }, attrs: [] };
  }

  return { text: {}, attrs: [] };
}

/** Writes a BannerFill into the banner. Self-contained too: it runs in the pre-paint script as well. */
export function fillBanner(root: ParentNode, fill: BannerFill) {
  for (const [key, value] of Object.entries(fill.text)) {
    root.querySelectorAll(`[data-rl="${key}"]`).forEach((element) => {
      element.textContent = value;
    });
  }
  for (const [selector, name, value] of fill.attrs) {
    root.querySelectorAll(selector).forEach((element) => {
      if (value === null) element.removeAttribute(name);
      else element.setAttribute(name, value);
    });
  }
}

/** This device's progress for one exam. Clears both keys quietly once they are older than the TTL. */
export function readProgress(exam: string, now = Date.now()): ExamProgress {
  try {
    const store = window.localStorage;
    const { progress, expired } = deriveProgress(
      exam,
      store.getItem(checkKey(exam)),
      store.getItem(planKey(exam)),
      now,
      PROGRESS_TTL_DAYS,
    );
    if (expired) {
      store.removeItem(checkKey(exam));
      store.removeItem(planKey(exam));
    }
    return progress;
  } catch {
    return { kind: "none" }; // storage blocked
  }
}

const ABANDON_QUEUE = "rl:check:abandon-queue";

const queueAbandon = (sessionId: string) => {
  try {
    const queued: unknown = JSON.parse(window.localStorage.getItem(ABANDON_QUEUE) ?? "[]");
    const ids = Array.isArray(queued) ? queued.filter((id) => typeof id === "string") : [];
    window.localStorage.setItem(ABANDON_QUEUE, JSON.stringify([...new Set([...ids, sessionId])]));
  } catch {
    // storage blocked: the server ends the session at its own expiry
  }
};

/** Tells the server a check was dropped. Fire-and-forget; queued while offline. */
export function abandonSession(sessionId: string) {
  if (!navigator.onLine) return queueAbandon(sessionId);
  fetch(`/api/check/${encodeURIComponent(sessionId)}/abandon`, { method: "POST", keepalive: true }).catch(() =>
    queueAbandon(sessionId),
  );
}

/** Sends anything queued while offline. Call on load and on the `online` event. */
export function flushAbandonQueue() {
  if (!navigator.onLine) return;
  try {
    const queued: unknown = JSON.parse(window.localStorage.getItem(ABANDON_QUEUE) ?? "[]");
    window.localStorage.removeItem(ABANDON_QUEUE);
    if (Array.isArray(queued)) queued.filter((id) => typeof id === "string").forEach(abandonSession);
  } catch {
    // storage blocked or malformed: nothing to send
  }
}

/** Drops this exam's check from the device and tells the server. */
export function startOver(exam: string) {
  const progress = readProgress(exam);
  try {
    window.localStorage.removeItem(checkKey(exam));
  } catch {
    // storage blocked: nothing was kept
  }
  if (progress.kind === "check_in_progress" || progress.kind === "check_finished") abandonSession(progress.sessionId);
}
