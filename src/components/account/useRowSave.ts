import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { isLoggedOut } from "@/components/app-dialog/useSending";
import { sendWhenConnected } from "@/components/offline/connection";

const SAVED_MS = 2_000;
export type RowStatus = "saved" | "failed" | null;

/** "Saved" beside a row, for 2 seconds. */
export function useSavedNote() {
  const [status, setStatus] = useState<RowStatus>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  function show(next: RowStatus) {
    clearTimeout(timer.current);
    setStatus(next);
    if (next === "saved") timer.current = setTimeout(() => setStatus(null), SAVED_MS);
  }
  return { status, show };
}

/**
 * Shows a choice at once and saves it behind the page, one request at a time, so the latest choice wins. Offline it waits
 * for the connection. If it can't be saved, the old value returns.
 */
export function useRowSave<T>(start: T, send: (value: T) => Promise<unknown>, onShow: (value: T) => void = () => {}) {
  const router = useRouter();
  const [value, setValue] = useState(start);
  const { status, show } = useSavedNote();
  const saved = useRef(start);
  const latest = useRef(start);
  /** The choice that couldn't be saved. */
  const tried = useRef(start);
  const isSending = useRef(false);

  function set(next: T) {
    latest.current = next;
    setValue(next);
    onShow(next);
  }

  async function sendLatest() {
    if (isSending.current) return;
    isSending.current = true;
    try {
      do {
        let sent = latest.current;
        await sendWhenConnected(
          () => {
            sent = latest.current;
            return send(sent);
          },
          () => {},
        );
        saved.current = sent;
      } while (saved.current !== latest.current);
      show("saved");
      // The other signed-in pages may be in memory with the old value.
      router.refresh();
    } catch (error) {
      console.error("[account]", error);
      if (isLoggedOut(error)) router.refresh();
      tried.current = latest.current;
      set(saved.current);
      show("failed");
    } finally {
      isSending.current = false;
    }
  }

  function save(next: T) {
    show(null);
    set(next);
    void sendLatest();
  }

  return { value, status, save, retry: () => save(tried.current) };
}
