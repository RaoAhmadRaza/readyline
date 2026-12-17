"use client";

import { usePeel } from "../hero/Sticker";

const REST = -4;
const PEELED = 2;

/** White pill with a line on each side. It turns over when all four rules are met. */
export function RulesSticker({ isReady }: { isReady: boolean }) {
  const peel = usePeel(REST, PEELED);

  return (
    <div data-sticker-slap className="rules-sticker">
      <div className="rules-sticker-body" {...peel}>
        <div data-ready={isReady || undefined} className="rules-sticker-sides">
          <p aria-hidden={isReady}>We never say ‘you will pass’.</p>
          <p aria-hidden={!isReady}>Ready means book it.</p>
        </div>
      </div>
    </div>
  );
}
