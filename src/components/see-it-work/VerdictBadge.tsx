"use client";

import { useEffect, useState, type Ref } from "react";
import { READY_LINE, SECTION_MINIMUM } from "./demoSteps";
import { Sparks } from "./Sparks";

type Props = { ref: Ref<HTMLDivElement>; isReady: boolean; setupPercent: number };

/** The verdict, with the four rules behind it: shown on hover or focus, kept open by a click. */
export function VerdictBadge({ ref, isReady, setupPercent }: Props) {
  const [isPeeking, setIsPeeking] = useState(false);
  const [isPinned, setIsPinned] = useState(false);
  const isOpen = isPeeking || isPinned;

  useEffect(() => {
    if (!isOpen) return;
    const close = () => {
      setIsPeeking(false);
      setIsPinned(false);
    };
    const closeOnEscape = ({ key }: globalThis.KeyboardEvent) => key === "Escape" && close();
    // Safari doesn't focus a clicked button, so losing focus can't be relied on to close it.
    const closeOutside = ({ target }: globalThis.PointerEvent) => !(target as Element).closest(".see-badge-slot") && close();
    document.addEventListener("keydown", closeOnEscape);
    document.addEventListener("pointerdown", closeOutside);
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      document.removeEventListener("pointerdown", closeOutside);
    };
  }, [isOpen]);

  const rules = [
    { text: `Two mocks in a row at ${READY_LINE}+`, isMet: true },
    { text: "Both mocks from unseen questions", isMet: true },
    { text: `No section under ${SECTION_MINIMUM}%. Setup: ${setupPercent}%`, isMet: isReady },
    { text: "Second mock under 14 days old", isMet: true },
  ];

  return (
    <div
      ref={ref}
      data-stamp
      className="see-badge-slot"
      onPointerEnter={({ pointerType }) => pointerType === "mouse" && setIsPeeking(true)}
      onPointerLeave={() => setIsPeeking(false)}
      onFocus={({ target }) => target.matches(":focus-visible") && setIsPeeking(true)}
      onBlur={() => {
        setIsPeeking(false);
        setIsPinned(false);
      }}
    >
      <Sparks count={10} radiusX={178} radiusY={62} length={26} />
      <button
        type="button"
        data-flip
        data-ready={isReady || undefined}
        aria-expanded={isOpen}
        aria-controls="see-rules"
        className="see-badge"
        onClick={() => {
          setIsPinned(!isPinned);
          if (isPinned) setIsPeeking(false);
        }}
      >
        {isReady ? "Ready" : "Not yet"}
      </button>
      <div id="see-rules" data-open={isOpen || undefined} className="see-rules">
        <p>The four rules</p>
        <ol>
          {rules.map(({ text, isMet }) => (
            <li key={text} data-failed={!isMet || undefined}>
              <span aria-hidden="true">{isMet ? "✓" : "✗"}</span>
              <span className="sr-only">{isMet ? "Met: " : "Not met: "}</span>
              {text}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
