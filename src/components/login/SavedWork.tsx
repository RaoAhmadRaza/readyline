import { useSyncExternalStore } from "react";
import { TickIcon } from "@/components/app-menu/icons";
import { deriveProgress, PROGRESS_TTL_DAYS } from "@/lib/progress";
import { savedWork, type Saved } from "./savedRow";

const noSubscribe = () => () => {};

/** A string, so React sees a stable value. */
function snapshot(exams: string[]) {
  try {
    const saved = savedWork(exams, (key) => localStorage.getItem(key), Date.now(), PROGRESS_TTL_DAYS, deriveProgress);
    return saved ? JSON.stringify(saved) : "";
  } catch {
    return ""; // storage blocked
  }
}

/** "Your check is safe: 6 of 10." The server can't know, so it sends the row hidden; SAVED_SCRIPT fills it before the first paint. */
export function SavedWork({ exams }: { exams: string[] }) {
  const raw = useSyncExternalStore(noSubscribe, () => snapshot(exams), () => "");
  const saved = raw ? (JSON.parse(raw) as Saved) : null;
  return (
    <div className="login-saved" data-login-saved hidden={!saved} suppressHydrationWarning>
      <span className="login-saved-tick">
        <TickIcon />
      </span>
      <p>
        <strong suppressHydrationWarning>{saved?.title ?? ""}</strong>
        <span suppressHydrationWarning>{saved?.line ?? ""}</span>
      </p>
    </div>
  );
}
