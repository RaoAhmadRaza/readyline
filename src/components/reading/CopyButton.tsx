"use client";

import { useEffect, useState } from "react";

const TOAST_MS = 1600;

export function CopyButton({ code }: { code: string }) {
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(""), TOAST_MS);
    return () => window.clearTimeout(timer);
  }, [message]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setMessage("Copied");
    } catch {
      setMessage("Couldn’t copy. Select the code instead.");
    }
  };

  return (
    <>
      <button type="button" aria-label="Copy code" data-copied={message === "Copied" || undefined} className="reading-copy" onClick={copy}>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <g className="reading-copy-sheets">
            <rect x="9" y="9" width="11" height="11" rx="2.5" />
            <path d="M5 15H4.5A1.5 1.5 0 0 1 3 13.5V4.5A1.5 1.5 0 0 1 4.5 3H13.5A1.5 1.5 0 0 1 15 4.5V5" />
          </g>
          <path className="reading-copy-check" pathLength="1" d="M4.5 12.5 10 18 20 6.5" />
        </svg>
      </button>
      <p role="status" data-open={message !== "" || undefined} className="reading-toast">
        {message}
      </p>
    </>
  );
}
