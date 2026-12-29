import { noteFailure, serverError } from "@/components/offline/connection";
import type { ServerClock } from "./clock";
import type { MockChange, MockSession, MockStatus, NumberedQuestion } from "./types";

const TIMEOUT_MS = 10_000;

/** The mock was finished, here or somewhere else. */
export class Finished extends Error {
  resultUrl: string;
  constructor(resultUrl: string) {
    super("Finished");
    this.resultUrl = resultUrl;
  }
}

/** The server says there is still time: this page's clock ran ahead. */
export class NotYet extends Error {}

type Timed = { now: number; endsAt: number };
const isTimed = (body: unknown): body is Timed => typeof (body as Timed | null)?.now === "number" && typeof (body as Timed).endsAt === "number";

export class MockApi {
  #attempt: string;
  #clock: ServerClock;

  constructor(attempt: string, clock: ServerClock) {
    this.#attempt = attempt;
    this.#clock = clock;
  }

  async #call<T>(path: string, init: RequestInit = {}): Promise<T> {
    const url = `/api/mocks/${encodeURIComponent(this.#attempt)}${path}`;
    const sentAt = performance.now();
    const response = await fetch(url, {
      cache: "no-store",
      headers: init.body ? { "content-type": "application/json" } : undefined,
      signal: AbortSignal.timeout(TIMEOUT_MS),
      ...init,
    }).catch((error: unknown) => {
      noteFailure(error);
      throw error;
    });
    const body = (await response.json().catch(() => null)) as unknown;
    if (isTimed(body)) this.#clock.correct(body, sentAt, performance.now());
    if (response.status === 409) {
      const { resultUrl } = (body ?? {}) as { resultUrl?: string };
      throw resultUrl ? new Finished(resultUrl) : new NotYet();
    }
    if (!response.ok || body === null) throw serverError(url, response.status);
    return body as T;
  }

  session = () => this.#call<MockSession>("");

  questions = async (from: number, count: number) => (await this.#call<{ questions: NumberedQuestion[] }>(`/questions?from=${from}&count=${count}`)).questions;

  /** `isLeaving`: the page is going away, and the browser finishes the request without it. */
  save = (changes: MockChange[], current: number, isLeaving = false) =>
    this.#call<Timed & { status: MockStatus }>("/progress", {
      method: "PUT",
      body: JSON.stringify({ changes, current }),
      ...(isLeaving ? { keepalive: true, signal: undefined } : {}),
    });

  finish = (changes: MockChange[], reason: "submit" | "time") =>
    this.#call<{ resultUrl: string }>("/finish", { method: "POST", body: JSON.stringify({ changes, reason }) });
}
