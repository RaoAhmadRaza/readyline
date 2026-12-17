"use client";

import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";

type Props = {
  as?: "div" | "li";
  /** Gives the bubble an id, for controls that point to it with `aria-describedby`. */
  id?: string;
  tip: ReactNode;
  /** Where the slot sits in its row, 0 to 1. Keeps the bubbles of the outer items inside the card. */
  at?: number;
  /** For links: the first tap shows the bubble, the second follows the link. */
  holdsFirstTap?: boolean;
  className?: string;
  children: ReactNode;
};

/** A bubble that opens on hover, keyboard focus or tap. Esc or a tap elsewhere closes it, and the pointer can rest on it. */
export function TipSlot({ as: Tag = "div", id, tip, at = 0.5, holdsFirstTap, className = "", children }: Props) {
  const slot = useRef<HTMLElement>(null);
  const pointer = useRef("");
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const listeners = new AbortController();
    const { signal } = listeners;
    window.addEventListener("keydown", ({ key }) => key === "Escape" && setIsOpen(false), { signal });
    window.addEventListener("pointerdown", ({ target }) => !slot.current?.contains(target as Node) && setIsOpen(false), { signal });
    return () => listeners.abort();
  }, [isOpen]);

  const onTap = (event: MouseEvent) => {
    const isMouse = pointer.current === "mouse" || event.detail === 0; // 0 is a keyboard press
    if (isMouse) return;
    if (holdsFirstTap && !isOpen) {
      event.preventDefault();
      event.stopPropagation();
    }
    setIsOpen(!isOpen);
  };

  return (
    <Tag
      ref={slot as never}
      className={`home-tip-slot ${className}`}
      style={{ "--at": at } as CSSProperties}
      onPointerDownCapture={(event) => {
        pointer.current = event.pointerType;
      }}
      onPointerEnter={({ pointerType }) => pointerType === "mouse" && setIsOpen(true)}
      onPointerLeave={({ pointerType }) => pointerType === "mouse" && setIsOpen(false)}
      onFocus={({ target }) => target.matches(":focus-visible") && setIsOpen(true)}
      onBlur={() => setIsOpen(false)}
      onClickCapture={onTap}
    >
      {children}
      <span role="tooltip" id={id} aria-hidden={id ? undefined : true} data-open={isOpen || undefined} className="home-tip">
        {tip}
      </span>
    </Tag>
  );
}
