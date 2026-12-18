"use client";

import type { PointerEvent } from "react";
import { releases } from "@/data/trust";
import { TipSlot } from "../home/TipSlot";
import { tipAt } from "./tipAt";

/** Speeds the pulse up from where it is, so the ring never jumps. */
const pulseAt = (rate: number) => (event: PointerEvent<HTMLElement>) =>
  event.currentTarget.querySelector("[data-pulse]")?.getAnimations().forEach((pulse) => pulse.updatePlaybackRate(rate));

export const ReleaseWatch = () => (
  <div data-releases className="trust-releases">
    <h3 data-type className="trust-releases-title">
      RELEASE WATCH
    </h3>
    <ul data-line className="trust-release-list">
      {releases.map(({ name, note, state }, i) => (
        <TipSlot key={name} as="li" id={`trust-release-${i}`} tip={note} at={tipAt(i, releases.length)}>
          <button type="button" data-release={state} aria-describedby={`trust-release-${i}`} className="trust-release" onPointerEnter={pulseAt(2)} onPointerLeave={pulseAt(1)}>
            {state === "review" && (
              <span data-dot aria-hidden="true" className="trust-dot">
                <span data-pulse />
              </span>
            )}
            {name}
            {state === "review" ? (
              <>
                <span aria-hidden="true"> · </span>
                <span className="sr-only">, </span>in review
              </>
            ) : (
              <>
                <span className="sr-only">, rechecked</span>
                <svg aria-hidden="true" viewBox="0 0 32 32" className="trust-check">
                  <path data-check d="M6 17.5 13 24 26 9" />
                </svg>
              </>
            )}
          </button>
        </TipSlot>
      ))}
    </ul>
  </div>
);
