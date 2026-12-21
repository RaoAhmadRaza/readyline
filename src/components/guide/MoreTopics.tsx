"use client";

import Link from "next/link";
import { useState, type CSSProperties } from "react";
import type { GuideTopic } from "./content";

/** "+ N more": opens the rest of a card's topics in place, so a visitor sees every topic without leaving. */
export function MoreTopics({ id, topics, base }: { id: string; topics: GuideTopic[]; base: string }) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <div id={id} className="guide-more" data-open={isOpen || undefined}>
        <ul className="guide-topics">
          {topics.map((topic, i) => (
            <li key={topic.slug} style={{ "--i": i } as CSSProperties}>
              <Link href={`${base}#${topic.slug}`} className="guide-topic">
                {topic.title}
                  <span aria-hidden="true">→</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <button type="button" className="guide-toggle" aria-expanded={isOpen} aria-controls={id} onClick={() => setIsOpen(!isOpen)}>
        {isOpen ? "Show fewer" : `+ ${topics.length} more`}
      </button>
    </>
  );
}
