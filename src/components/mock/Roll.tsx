import { useState } from "react";

/** A number that rolls up to its next value. The old one leaves while the new one arrives. */
export function Roll({ value }: { value: number | string }) {
  const [shown, setShown] = useState<{ now: number | string; before?: number | string }>({ now: value });
  if (shown.now !== value) setShown({ now: value, before: shown.now });
  const { now, before } = shown;

  return (
    <span className="mock-roll">
      {before !== undefined && (
        <span key={`${before} out`} aria-hidden="true" className="mock-roll-out">
          {before}
        </span>
      )}
      <span key={now} className={before === undefined ? undefined : "mock-roll-in"}>
        {now}
      </span>
    </span>
  );
}
