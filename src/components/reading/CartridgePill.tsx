"use client";

import { useEffect, useState } from "react";

/** The cartridge name, with a note that opens on hover, focus or tap. Esc closes it, and the pointer can rest on it. */
export function CartridgePill() {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => event.key === "Escape" && setIsOpen(false);
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [isOpen]);

  return (
    <span
      className="reading-cartridge-slot"
      onPointerEnter={(event) => event.pointerType === "mouse" && setIsOpen(true)}
      onPointerLeave={(event) => event.pointerType === "mouse" && setIsOpen(false)}
    >
      <button
        type="button"
        aria-describedby="reading-cartridge-tip"
        className="reading-cartridge"
        onFocus={() => setIsOpen(true)}
        onBlur={() => setIsOpen(false)}
        onClick={() => setIsOpen(true)}
      >
        cartridge: app_custom
      </button>
      <span role="tooltip" id="reading-cartridge-tip" data-open={isOpen || undefined} className="reading-tip">
        Your code lives in app_custom, which sits left of app_storefront_base in the cartridge path.
      </span>
    </span>
  );
}
