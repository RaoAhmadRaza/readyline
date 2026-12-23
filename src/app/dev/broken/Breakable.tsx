"use client";

import { useState } from "react";

/** Throws while rendering for as long as <html data-broken> is set, so a test can mend it and press "Try again". */
export function Breakable() {
  const [, render] = useState(0);
  if (typeof document !== "undefined" && document.documentElement.hasAttribute("data-broken")) throw new Error("Broken on purpose: secret browser detail");
  const breakIt = () => {
    document.documentElement.setAttribute("data-broken", "");
    render((n) => n + 1);
  };
  return (
    <button type="button" onClick={breakIt}>
      Break this page
    </button>
  );
}
