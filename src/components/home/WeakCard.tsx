"use client";

import { useRef } from "react";
import { homeDemo } from "@/data/homeDemo";
import { HomeCard } from "./HomeCard";
import { TipSlot } from "./TipSlot";

const { correct, needs, of, pct, section } = homeDemo.weak;

type Props = { isPractised: boolean; isAsking: boolean; onAsk: (isAsking: boolean) => void; onPractise: () => void };

/** Practice changes the line under the pill, never the score: only mocks count toward readiness. */
export function WeakCard({ isPractised, isAsking, onAsk, onPractise }: Props) {
  const pill = useRef<HTMLButtonElement>(null);
  const shown = isPractised ? "praise" : isAsking ? "chip" : "needs";

  const practise = () => {
    onPractise();
    pill.current?.focus({ preventScroll: true }); // the chip is about to go
  };

  return (
    <HomeCard id="weak" title="What is still weak?" isCyan>
      <TipSlot id="home-weak-tip" tip={`${correct} of ${of} correct · ${needs - correct} more to reach 60%`} className="home-weak-slot">
        <button ref={pill} type="button" aria-describedby="home-weak-tip" aria-expanded={shown === "chip"} className="home-weak-pill" onClick={() => onAsk(!isAsking && !isPractised)}>
          <i className="home-weak-fill" />
          <span>
            {section} <span data-percent>{pct}</span>%
          </span>
        </button>
      </TipSlot>
      <div className="home-weak-lines" data-shown={shown}>
        <p className="home-note" inert={shown !== "needs"}>
          Needs 60%
        </p>
        <button type="button" className="home-chip" inert={shown !== "chip"} onClick={practise}>
          Do 20 Setup questions →
        </button>
        <div className="home-praise" inert={shown !== "praise"}>
          <p>Practice is going well. Your next mock decides.</p>
          <TipSlot id="home-info-tip" at={0.94} tip="Readiness counts mocks, not practice.">
            <button type="button" aria-label="Why the score did not change" aria-describedby="home-info-tip" className="home-info">
              <i>i</i>
            </button>
          </TipSlot>
        </div>
      </div>
    </HomeCard>
  );
}
