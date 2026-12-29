"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";

const KEY = "rl:home-done";
/** Longer than every animation it starts. */
const PLAYED_MS = 1000;

type Seen = { scope: string; done: string[] };

function readSeen(): Seen | null {
  try {
    const seen = JSON.parse(sessionStorage.getItem(KEY) ?? "null");
    return typeof seen?.scope === "string" && Array.isArray(seen.done) ? seen : null;
  } catch {
    return null; // storage is blocked or damaged: no tick is drawn, nothing else changes
  }
}

function writeSeen(seen: Seen) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(seen));
  } catch {
    // Without storage the tick is only never drawn.
  }
}

type TaskTicksProps = {
  /** The exam and the day: another one starts afresh. */
  scope: string;
  doneIds: string[];
  children: ReactNode;
};

/** Draws the tick of a task finished since this tab last looked. The first look only remembers. */
export function TaskTicks({ scope, doneIds, children }: TaskTicksProps) {
  const root = useRef<HTMLDivElement>(null);
  const done = doneIds.join("|");

  useLayoutEffect(() => {
    const ids = done ? done.split("|") : [];
    const seen = readSeen();
    writeSeen({ scope, done: ids });
    if (seen?.scope !== scope) return;
    const fresh = ids.filter((id) => !seen.done.includes(id));
    if (fresh.length === 0) return;
    const card = root.current!;
    const rows = [...card.querySelectorAll<HTMLElement>("[data-task]")].filter(({ dataset }) => fresh.includes(dataset.task!));
    // React doesn't know these attributes, so it leaves them alone.
    card.dataset.fresh = "";
    for (const row of rows) row.dataset.fresh = "";
    // Taken off again, or the animations would replay when the page is shown again after Back.
    window.setTimeout(() => {
      for (const element of [card, ...rows]) delete element.dataset.fresh;
    }, PLAYED_MS);
  }, [scope, done]);

  return (
    <div ref={root} className="hs-today">
      {children}
    </div>
  );
}
