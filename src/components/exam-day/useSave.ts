import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { sendWhenConnected, serverError } from "@/components/offline/connection";
import type { Outcome, SaveTo } from "./types";

const TIMEOUT_MS = 15_000;
const LOGGED_OUT = 401;
const DATE_CHANGED = 409;

export async function put(url: string, body: object) {
  const response = await fetch(url, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw serverError(url, response.status);
}

/** The page itself is out of date: reading it again leads to the login page, or to the right face. */
export const isOutdated = (error: unknown) => [LOGGED_OUT, DATE_CHANGED].includes((error as { status?: number } | null)?.status ?? 0);

/** What was changed last: "Saved" and "Couldn't save" stand next to it. */
export type Part = "answer" | "match" | "mayCount" | "sections";
export type SaveState = { part: Part; status: "saving" | "saved" | "failed" } | null;

/**
 * Shows a choice at once and saves it behind the page, one request at a time: whatever was chosen meanwhile goes next, so
 * the latest choice wins. Offline it waits for the connection.
 */
export function useSave(saveTo: SaveTo, initial: Outcome | null, start: Outcome | null) {
  const router = useRouter();
  const [saved, setSaved] = useState(initial);
  const [draft, setDraft] = useState(start);
  const [state, setState] = useState<SaveState>(start && start !== initial ? { part: "answer", status: "saving" } : null);
  const latest = useRef(start);
  const isSending = useRef(false);

  async function send() {
    if (isSending.current) return;
    isSending.current = true;
    const { exam, examDate, sample } = saveTo;
    let sent: Outcome | null = null;
    try {
      do {
        await sendWhenConnected(
          () => {
            sent = latest.current;
            return put(`/api/exam-day/${exam}`, { ...sent, examDate, sample });
          },
          () => {},
        );
      } while (sent !== latest.current);
      setSaved(sent);
      setState((current) => current && { ...current, status: "saved" });
    } catch (error) {
      console.error("[exam day]", error);
      if (isOutdated(error)) router.refresh();
      setState((current) => current && { ...current, status: "failed" });
    } finally {
      isSending.current = false;
    }
  }

  function save(next: Outcome, part: Part) {
    latest.current = next;
    setDraft(next);
    setState({ part, status: "saving" });
    void send();
  }

  function retry() {
    setState((current) => current && { ...current, status: "saving" });
    void send();
  }

  return { saved, draft, state, save, send, retry };
}
