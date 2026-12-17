"use client";

import { useRef, type PointerEvent } from "react";
import { homeDemo } from "@/data/homeDemo";
import { prefersReducedMotion, useGSAP } from "@/lib/motion";
import { Readout } from "../see-it-work/Readout";
import { HomeCard } from "./HomeCard";
import { flickerLcd, rollLcd, writeLcd } from "./motion/lcd";
import { TipSlot } from "./TipSlot";

const { attempted: firstCount, total } = homeDemo;

export function AttemptedCard({ attempted }: { attempted: number }) {
  const lcd = useRef<HTMLDivElement>(null);
  const shown = useRef(firstCount);

  useGSAP(
    () => {
      if (shown.current === attempted) return;
      shown.current = attempted;
      if (prefersReducedMotion()) writeLcd(lcd.current!, attempted);
      else rollLcd(lcd.current!, attempted, 0.6);
    },
    { dependencies: [attempted] },
  );
  const flicker = ({ currentTarget }: PointerEvent) => {
    if (!prefersReducedMotion()) flickerLcd(currentTarget);
  };

  return (
    <HomeCard id="attempted">
      <TipSlot tip={`${attempted} of ${total} practice questions`} className="home-lcd-slot">
        <div ref={lcd} data-lcd-box data-count={attempted} onPointerEnter={flicker}>
          <Readout value={`${firstCount}/${total}`} label={`${attempted} of ${total} practice`} className="home-lcd" />
        </div>
      </TipSlot>
      <p className="home-note">questions attempted</p>
    </HomeCard>
  );
}
