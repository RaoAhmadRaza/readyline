"use client";

import { Flip } from "gsap/Flip";
import { useRef, type KeyboardEvent } from "react";
import { codeSamples } from "@/data/codeSamples";
import { EASE, gsap, prefersReducedMotion, useGSAP } from "@/lib/motion";

gsap.registerPlugin(Flip);

type Props = { selected: number; panelId: string; onSelect: (index: number) => void };

export const tabId = (index: number) => `reading-tab-${codeSamples[index].id}`;

export function SampleTabs({ selected, panelId, onSelect }: Props) {
  const list = useRef<HTMLDivElement>(null);
  const before = useRef<Flip.FlipState>(undefined);

  // One white pill, shared by all the chips: it slides from the old chip to the new one.
  useGSAP(
    () => {
      if (!before.current) return;
      Flip.from(before.current, { targets: "[data-flip-id]", duration: 0.45, ease: EASE.out });
      before.current = undefined;
    },
    { dependencies: [selected], scope: list },
  );

  const select = (index: number) => {
    if (index === selected) return;
    if (!prefersReducedMotion()) before.current = Flip.getState(list.current!.querySelector("[data-flip-id]"));
    onSelect(index);
  };

  const moveFocus = (event: KeyboardEvent<HTMLDivElement>) => {
    const last = codeSamples.length - 1;
    const targets: Record<string, number> = {
      ArrowRight: selected === last ? 0 : selected + 1,
      ArrowLeft: selected === 0 ? last : selected - 1,
      Home: 0,
      End: last,
    };
    const next = targets[event.key];
    if (next === undefined) return;
    event.preventDefault();
    list.current!.querySelectorAll<HTMLElement>('[role="tab"]')[next].focus();
    select(next);
  };

  return (
    <div ref={list} role="tablist" aria-label="Code samples" className="reading-tabs" onKeyDown={moveFocus}>
      {codeSamples.map((sample, index) => (
        <button
          key={sample.id}
          type="button"
          role="tab"
          id={tabId(index)}
          aria-selected={index === selected}
          aria-controls={panelId}
          tabIndex={index === selected ? 0 : -1}
          data-tab
          className="reading-tab"
          onClick={() => select(index)}
        >
          {index === selected && <span data-flip-id="reading-thumb" className="reading-tab-thumb" />}
          {sample.chip}
        </button>
      ))}
    </div>
  );
}
