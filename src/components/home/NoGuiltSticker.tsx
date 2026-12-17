"use client";

import { prefersReducedMotion } from "@/lib/motion";

const REST = "rotate(-6deg)";
const WOBBLE = [REST, "rotate(-15deg)", "rotate(1deg)", "rotate(-9deg)", "rotate(-4deg)", REST].map((transform) => ({ transform }));

/** The outer element slaps on with the scroll story; the inner one peels on hover (CSS) and wobbles on click. */
export const NoGuiltSticker = () => (
  <div className="home-sticker">
    <p
      className="home-sticker-body"
      onClick={({ currentTarget }) => {
        if (!prefersReducedMotion()) currentTarget.animate(WOBBLE, { duration: 650, easing: "ease-in-out" });
      }}
    >
      no guilt, no streak shaming
    </p>
  </div>
);
