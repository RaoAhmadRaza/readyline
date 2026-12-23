"use client";

import "./offline.css";
import { useEffect, useState, useSyncExternalStore, type CSSProperties } from "react";
import { CheckIcon } from "@/components/explained/icons";
import { watchQueue } from "@/components/report/device";
import { CloudOffIcon } from "@/components/report/icons";
import { getSnapshot, ONLINE, subscribe } from "./connection";

const COLLAPSE_MS = 180;

type Props = {
  /** Height of the page's sticky header, in px: the bar sticks right under it. */
  top: number;
  /** Reading pages (the guide): only when an answer is waiting to be sent. */
  onlyUnsent?: boolean;
};

/** Put it right after the header on app screens. Reports waiting on this device go when it says "Back online". */
export function OfflineBar({ top, onlyUnsent = false }: Props) {
  const { status, hasUnsent } = useSyncExternalStore(subscribe, getSnapshot, () => ONLINE);
  const isOpen = status !== "online" && (hasUnsent || !onlyUnsent);
  /** What the bar shows; it keeps "Back online" while it closes. */
  const [look, setLook] = useState<"offline" | "back" | null>(null);
  if (isOpen && status !== look) setLook(status);

  useEffect(() => watchQueue(), []);
  useEffect(() => {
    if (isOpen) return;
    const timer = setTimeout(() => setLook(null), COLLAPSE_MS);
    return () => clearTimeout(timer);
  }, [isOpen]);

  return (
    <div role="status" className="offline" data-open={isOpen || undefined} style={{ "--offline-top": `${top}px` } as CSSProperties}>
      <div className="offline-clip">
        {look && (
          <div className="offline-bar" data-look={look}>
            <span key={look} className="offline-text">
              {look === "back" ? (
                <>
                  <span className="offline-check">
                    <CheckIcon />
                  </span>
                  Back online
                </>
              ) : (
                <>
                  <CloudOffIcon className="offline-icon" />
                  You&apos;re offline. Your answers are kept and will be checked when you&apos;re back.
                </>
              )}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
