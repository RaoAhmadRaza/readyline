"use client";

import "./sky.css";
import { useEffect, useRef, type CSSProperties } from "react";
import { CloudShape } from "../hero/Clouds";

/** `swing` is how far a cloud drifts each way. The far ones are fainter. */
const CLOUDS = [
  { left: "83.5%", top: "9.3%", width: "18.5%", flip: true, swing: "-5vw", seconds: 46, isFar: true },
  { left: "1.8%", top: "45%", width: "9.6%", swing: "6.5vw", seconds: 38, isFar: true },
  { left: "26%", top: "62%", width: "15%", swing: "-6vw", seconds: 42, isFar: true },
  { left: "0.2%", top: "10.4%", width: "17.4%", swing: "5.5vw", seconds: 44 },
  { left: "86.8%", top: "47.7%", width: "12.6%", flip: true, swing: "-6.5vw", seconds: 34 },
  { left: "61%", top: "66%", width: "16%", flip: true, swing: "5vw", seconds: 40 },
  { left: "-7%", top: "76%", width: "15%", swing: "7vw", seconds: 48 },
];

const NEAR = "50% 0px"; // half a screen above and below

/** Four still clouds in the corners, clear of a centred column: the status pages (screen 16). Phones show the first two. */
const QUIET_CLOUDS = [
  { left: "3.4%", top: "5%", width: "16.3%" },
  { left: "81.5%", top: "82%", width: "15%" },
  { left: "81.5%", top: "10%", width: "15%" },
  { left: "6.8%", top: "27%", width: "10%" },
];

type Tone = "blue" | "ice" | "navy" | "cyan" | "lime" | "lit";

function LiveSky({ tone }: { tone: Tone }) {
  const sky = useRef<HTMLDivElement>(null);

  // Only windows near the screen exist (see sky.css): all of them at once would slow the first load on phones.
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([{ isIntersecting }]) => {
        sky.current!.toggleAttribute("data-near", isIntersecting);
        // All windows count from the same moment, so a cloud on the line between two sections never splits.
        sky.current!.getAnimations({ subtree: true }).forEach((drift) => {
          drift.startTime = 0;
        });
      },
      { rootMargin: NEAR },
    );
    observer.observe(sky.current!);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={sky} aria-hidden="true" data-tone={tone} className="sky">
      <div className="sky-view">
        {CLOUDS.map(({ swing, seconds, isFar, ...place }) => (
          <div key={place.left} data-far={isFar} style={{ "--swing": swing, "--seconds": `${seconds}s` } as CSSProperties}>
            <CloudShape {...place} />
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * The page's one sky. Every section renders it as a window onto the same clouds, which are fixed to the screen,
 * so scrolling only changes their colour. Put it first in the section.
 */
export const Sky = ({ tone }: { tone: Tone | "quiet" }) =>
  tone === "quiet" ? (
    <div aria-hidden="true" className="sky-quiet">
      {QUIET_CLOUDS.map((cloud) => (
        <CloudShape key={cloud.top} {...cloud} />
      ))}
    </div>
  ) : (
    <LiveSky tone={tone} />
  );
