import { Finished } from "./api";
import { retryDelay, withChange } from "./logic";
import type { MockChange } from "./types";

const WAIT_MS = 400;
/** The server takes this many at once. */
export const BATCH = 60;
/** Failures in a row, while online, before the learner is told. */
const TELL_AFTER = 3;

type Options = {
  send: (changes: MockChange[], current: number, isLeaving?: boolean) => Promise<unknown>;
  isOffline: () => boolean;
  onFinished: (resultUrl: string) => void;
  /** Something changed that must be written down or shown. */
  onUpdate: () => void;
};

/**
 * Sends changes in the background: 400 ms after the last one, one request at a time. A change leaves the list only when
 * the server has it. The page writes `unsent` to this device at the same moment.
 */
export class Saver {
  unsent: MockChange[];
  current: number;
  #hasMoved = false;
  #isSending = false;
  #isPaused = true;
  #failures = 0;
  #timer: ReturnType<typeof setTimeout> | undefined;
  #options: Options;

  constructor(options: Options, unsent: MockChange[], current: number) {
    this.#options = options;
    this.unsent = unsent;
    this.current = current;
  }

  get isInTrouble() {
    return this.#failures >= TELL_AFTER && !this.#options.isOffline();
  }

  add(change: MockChange) {
    this.unsent = withChange(this.unsent, change);
    this.#options.onUpdate();
    this.#schedule(WAIT_MS);
  }

  moveTo(n: number) {
    this.current = n;
    this.#hasMoved = true;
    this.#options.onUpdate();
    this.#schedule(WAIT_MS);
  }

  resume() {
    this.#isPaused = false;
    if (this.unsent.length > 0 || this.#hasMoved) this.#schedule(0);
  }

  /** Another tab, the final submit or a closed page takes over from here. */
  pause() {
    this.#isPaused = true;
    clearTimeout(this.#timer);
  }

  /** Now, without waiting: back online, or the page is shown again. An empty save still corrects the clock. */
  async flush() {
    if (this.#isPaused || this.#isSending) return;
    clearTimeout(this.#timer);
    this.#isSending = true;
    const sending = this.unsent.slice(0, BATCH);
    this.#hasMoved = false;
    try {
      await this.#options.send(sending, this.current);
      this.unsent = this.unsent.filter((change) => !sending.includes(change));
      this.#failures = 0;
      if (this.unsent.length > 0 || this.#hasMoved) this.#schedule(WAIT_MS);
    } catch (error) {
      if (error instanceof Finished) {
        this.pause();
        this.#options.onFinished(error.resultUrl);
        return;
      }
      this.#hasMoved = true; // not confirmed: tell the server again
      this.#failures += this.#options.isOffline() ? 0 : 1;
      this.#schedule(retryDelay(this.#failures));
    } finally {
      this.#isSending = false;
      this.#options.onUpdate();
    }
  }

  /** The page is being hidden or closed. What this sends stays in the list until a normal save confirms it. */
  leave() {
    if (this.#isPaused || (this.unsent.length === 0 && !this.#hasMoved)) return;
    void this.#options.send(this.unsent.slice(0, BATCH), this.current, true).catch(() => {});
  }

  #schedule(ms: number) {
    clearTimeout(this.#timer);
    if (!this.#isPaused) this.#timer = setTimeout(() => void this.flush(), ms);
  }
}
