"use client";

import { useEffect, useRef, useState } from "react";

/** A card counts as the current one once its top is this near the menu. */
const NEAR_TOP_PX = 160;

/** Desktop only: jumps to a card, and marks the one that is being read. Plain links, so they work without JavaScript. */
export function JumpList({ items }: { items: readonly { id: string; label: string }[] }) {
  const [current, setCurrent] = useState(items[0].id);
  /** The last cards never reach the top of a tall window, so the one that was pressed counts there. */
  const pressed = useRef<string | null>(null);

  useEffect(() => {
    const mark = () => {
      const isEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      if (!isEnd) pressed.current = null;
      const past = items.filter(({ id }) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) <= NEAR_TOP_PX);
      setCurrent(pressed.current ?? past.at(-1)?.id ?? items[0].id);
    };
    window.addEventListener("scroll", mark, { passive: true });
    return () => window.removeEventListener("scroll", mark);
  }, [items]);

  return (
    <nav aria-label="On this page" className="account-jump">
      {items.map(({ id, label }) => (
        <a
          key={id}
          href={`#${id}`}
          aria-current={id === current ? "true" : undefined}
          onClick={() => {
            pressed.current = id;
            setCurrent(id);
          }}
        >
          {label}
        </a>
      ))}
    </nav>
  );
}
