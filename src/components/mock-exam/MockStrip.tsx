"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { CheckIcon } from "@/components/explained/icons";
import { getSnapshot, ONLINE, subscribe } from "@/components/offline/connection";
import { watchQueue } from "@/components/report/device";
import { CloudOffIcon } from "@/components/report/icons";

export const NOT_SENT = "Not sent yet. Your answers are safe. Trying again.";

const BACK_MS = 4_000;
const CLOSE_MS = 180;

type Look = "offline" | "back" | "trouble";

const TEXT: Record<Look, string> = {
  offline: "You're offline. Keep going, your answers are kept here.",
  back: "Back online. All answers saved.",
  trouble: NOT_SENT,
};

/**
 * The line under the bar. The shared OfflineBar has other, fixed wording; this one reads the same connection.
 * "Back online" waits until every change is on the server.
 */
export function MockStrip({ hasUnsent, isInTrouble }: { hasUnsent: boolean; isInTrouble: boolean }) {
  const { status } = useSyncExternalStore(subscribe, getSnapshot, () => ONLINE);
  const [wasOffline, setWasOffline] = useState(false);
  const [isBack, setIsBack] = useState(false);
  if (status === "offline" && !wasOffline) {
    setWasOffline(true);
    setIsBack(false);
  }
  if (status !== "offline" && wasOffline && !hasUnsent) {
    setWasOffline(false);
    setIsBack(true);
  }

  // Reports made offline leave when the connection is back, as they do with OfflineBar.
  useEffect(() => watchQueue(), []);
  useEffect(() => {
    if (!isBack) return;
    const timer = setTimeout(() => setIsBack(false), BACK_MS);
    return () => clearTimeout(timer);
  }, [isBack]);

  const look: Look | null = status !== "offline" && isInTrouble ? "trouble" : wasOffline ? "offline" : isBack ? "back" : null;
  /** Keeps its text while it closes. */
  const [shown, setShown] = useState<Look | null>(null);
  if (look && look !== shown) setShown(look);
  useEffect(() => {
    if (look) return;
    const timer = setTimeout(() => setShown(null), CLOSE_MS);
    return () => clearTimeout(timer);
  }, [look]);

  return (
    <div role="status" className="mock-exam-strip" data-open={look !== null || undefined}>
      <div className="mock-exam-strip-clip">
        {shown && (
          <p className="mock-exam-strip-line">
            {shown === "offline" && <CloudOffIcon className="mock-exam-strip-icon" />}
            {shown === "back" && <CheckIcon className="mock-exam-strip-icon" />}
            <span>{TEXT[shown]}</span>
          </p>
        )}
      </div>
    </div>
  );
}
