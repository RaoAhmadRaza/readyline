"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { startOver } from "@/lib/progress";

const CONFIRM_MS = 4000;
const LABEL = "Start over";
const ASKING = "Tap again to start over";

/**
 * Two presses, no dialog. The first asks for 4 s (a line inside the button runs down); Esc, leaving the button or
 * the time running out cancels. The second clears this exam's check and opens a fresh one at question 1.
 */
export function StartOver({ slug }: { slug: string }) {
  const router = useRouter();
  const [isAsking, setIsAsking] = useState(false);

  useEffect(() => {
    if (!isAsking) return;
    const timer = setTimeout(() => setIsAsking(false), CONFIRM_MS);
    return () => clearTimeout(timer);
  }, [isAsking]);

  const press = () => {
    if (!isAsking) return setIsAsking(true);
    startOver(slug);
    router.push(`/exams/${slug}/check`);
  };

  return (
    <>
      <button
        type="button"
        aria-label={isAsking ? ASKING : LABEL}
        data-asking={isAsking || undefined}
        className="exam-start-over"
        onClick={press}
        onBlur={() => setIsAsking(false)}
        onKeyDown={(event) => event.key === "Escape" && setIsAsking(false)}
      >
        <span aria-hidden="true" data-shown={!isAsking || undefined}>
          {LABEL}
        </span>
        <span aria-hidden="true" data-shown={isAsking || undefined}>
          {ASKING}
        </span>
      </button>
      <span className="sr-only" aria-live="polite">
        {isAsking ? "Press again within 4 seconds to start over." : ""}
      </span>
    </>
  );
}
