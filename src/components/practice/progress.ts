import { retryDelay } from "@/components/report/logic";
import type { PracticeSession, Progress } from "./types";

const WAIT_MS = 400;
/** Failures in a row, while online, before the learner is told. */
const TELL_AFTER = 3;

/** The newer change wins, thing by thing. */
export const merge = (older: Progress, newer: Progress): Progress => ({
  current: newer.current ?? older.current,
  flags: { ...older.flags, ...newer.flags },
  saves: { ...older.saves, ...newer.saves },
  answers: { ...older.answers, ...newer.answers },
});

export const isEmpty = ({ current, flags = {}, saves = {}, answers = {} }: Progress) =>
  current === undefined && [flags, saves, answers].every((changes) => Object.keys(changes).length === 0);

const withChanges = <T>(list: T[], changes: [T, boolean][]) =>
  changes.reduce((rest, [item, isOn]) => [...rest.filter((other) => other !== item), ...(isOn ? [item] : [])], list);

/** The set as the learner left it: the server's copy with this device's unsent changes on top. */
export function overlay(session: PracticeSession, { current, flags = {}, saves = {}, answers = {} }: Progress): PracticeSession {
  const at = current ?? session.current;
  return {
    ...session,
    current: at,
    checked: at === session.current ? session.checked : null,
    flagged: withChanges(session.flagged, Object.entries(flags).map(([n, isOn]) => [Number(n), isOn])),
    saved: withChanges(session.saved, Object.entries(saves)),
    answers: { ...session.answers, ...answers },
  };
}

/** The server will never take this one, so sending it again is pointless. */
export const isRefused = (error: unknown) => (error as { status?: number } | null)?.status === 400;

type Options = {
  send: (changes: Progress, isLeaving?: boolean) => Promise<unknown>;
  isOffline: () => boolean;
  /** Something changed that must be written down or shown. */
  onUpdate: () => void;
};

/** Saves the learner's place, flags, saved questions and exam-style answers in the background, one request at a time. */
export class ProgressSaver {
  #waiting: Progress;
  #sending: Progress | null = null;
  #running: Promise<void> | null = null;
  #timer: ReturnType<typeof setTimeout> | undefined;
  #failures = 0;
  #isPaused = false;
  #options: Options;

  constructor(options: Options, unsent: Progress = {}) {
    this.#options = options;
    this.#waiting = unsent;
    if (!isEmpty(unsent)) this.#schedule(WAIT_MS);
  }

  /** Everything the server hasn't confirmed. */
  get unsent() {
    return this.#sending ? merge(this.#sending, this.#waiting) : this.#waiting;
  }

  get isInTrouble() {
    return this.#failures >= TELL_AFTER && !this.#options.isOffline();
  }

  add(change: Progress) {
    this.#waiting = merge(this.#waiting, change);
    this.#options.onUpdate();
    this.#schedule(WAIT_MS);
  }

  /** Now, without waiting: back online, or the page is shown again. */
  flush() {
    clearTimeout(this.#timer);
    if (!this.#isPaused) void this.#run().catch(() => {});
  }

  /** Until the server has everything. Throws when it can't be reached. */
  async drain() {
    while (!isEmpty(this.unsent)) await this.#run();
  }

  /** The page is being hidden or closed. What this sends stays in the list until a normal save confirms it. */
  leave() {
    if (!this.#isPaused && !isEmpty(this.unsent)) void this.#options.send(this.unsent, true).catch(() => {});
  }

  /** Another tab, the end of the set or a closed page takes over from here. */
  stop() {
    this.#isPaused = true;
    clearTimeout(this.#timer);
  }

  #run() {
    this.#running ??= this.#send().finally(() => {
      this.#running = null;
      if (!isEmpty(this.#waiting)) this.#schedule(this.#failures > 0 ? retryDelay(this.#failures) : WAIT_MS);
    });
    return this.#running;
  }

  async #send() {
    if (isEmpty(this.#waiting)) return;
    const changes = this.#waiting;
    this.#sending = changes;
    this.#waiting = {};
    try {
      await this.#options.send(changes);
      this.#failures = 0;
    } catch (error) {
      if (isRefused(error)) return;
      this.#waiting = merge(changes, this.#waiting);
      this.#failures += this.#options.isOffline() ? 0 : 1;
      throw error;
    } finally {
      this.#sending = null;
      this.#options.onUpdate();
    }
  }

  #schedule(ms: number) {
    clearTimeout(this.#timer);
    if (!this.#isPaused) this.#timer = setTimeout(() => this.flush(), ms);
  }
}
