import { secondsLeft } from "./logic";

const JUMP_MS = 2_000;

/**
 * The server's clock, as this page knows it. It runs on performance.now(), which doesn't move when someone changes the
 * device's clock, and it's corrected by every answer from the server.
 */
export class ServerClock {
  #offset = 0;
  /** The time of day minus performance.now(), when last looked at. */
  #gap: number | null = null;
  endsAt = 0;

  /** `sentAt` and `receivedAt` are performance.now() around the request: half of it is the way back. */
  correct({ now, endsAt }: { now: number; endsAt: number }, sentAt: number, receivedAt: number) {
    this.#offset = now - (sentAt + receivedAt) / 2;
    this.endsAt = endsAt;
    this.#gap ??= Date.now() - performance.now();
  }

  /**
   * True once after the computer slept (performance.now() can stand still then) or its clock was changed. Only the
   * server knows which, so ask it.
   */
  hasJumped() {
    const gap = Date.now() - performance.now();
    const hasJumped = this.#gap !== null && Math.abs(gap - this.#gap) > JUMP_MS;
    if (hasJumped) this.#gap = gap;
    return hasJumped;
  }

  now = () => Math.round(performance.now() + this.#offset);
  secondsLeft = () => secondsLeft(this.endsAt, this.now());
}
