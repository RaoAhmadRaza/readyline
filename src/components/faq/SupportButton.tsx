import { useEffect, useState } from "react";
import { SUPPORT_EMAIL } from "@/data/faq";

const COPIED_MS = 1500;

const MESSAGES = {
  copied: `${SUPPORT_EMAIL} copied`,
  failed: `Couldn’t copy. The address is ${SUPPORT_EMAIL}`,
};

/** The button opens an email. The chip beside it copies the address instead. */
export function SupportButton() {
  const [result, setResult] = useState<{ kind: keyof typeof MESSAGES }>();
  const [message, setMessage] = useState(""); // outlives the result, so the toast keeps its words while it fades

  useEffect(() => {
    if (!result) return;
    const timer = window.setTimeout(() => setResult(undefined), result.kind === "copied" ? COPIED_MS : COPIED_MS * 3);
    return () => window.clearTimeout(timer);
  }, [result]);

  const show = (kind: keyof typeof MESSAGES) => {
    setResult({ kind }); // a new object each time, so a second copy starts its own pause
    setMessage(MESSAGES[kind]);
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL);
      show("copied");
    } catch {
      show("failed");
    }
  };

  return (
    <div data-support className="faq-support">
      <div data-magnetic="10" className="faq-magnet">
        <a href={`mailto:${SUPPORT_EMAIL}`} className="pill faq-email">
          <span className="relative">Email support</span>
        </a>
      </div>
      <div className="faq-chip-slot">
        <button type="button" data-copied={result?.kind === "copied" || undefined} className="faq-chip" onClick={copy}>
          {result?.kind === "copied" ? "Copied ✓" : "Copy email"}
        </button>
      </div>
      <p role="status" data-open={result !== undefined || undefined} className="faq-toast">
        {message}
      </p>
    </div>
  );
}
