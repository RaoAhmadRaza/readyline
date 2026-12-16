"use client";

import "./explained.css";
import "./phones.css";
import "./responsive.css";
import { useRef, useState } from "react";
import { useIsLive } from "@/lib/useIsLive";
import { CloudShape, type Cloud } from "../hero/Clouds";
import { UnderlineScribble } from "../hero/CloudScribble";
import { rankSections, type RankMode } from "./explained.data";
import { PointsPhone } from "./PointsPhone";
import { QuestionPhone } from "./QuestionPhone";
import { RankToggle } from "./RankToggle";
import { RowText } from "./RowText";
import { Ticker } from "./Ticker";
import { useExplainedMotion } from "./useExplainedMotion";

const CLOUDS: Cloud[] = [
  { left: "30.5%", top: "4.5%", width: "8.6%" },
  { left: "90.5%", top: "19%", width: "9%", flip: true },
  { left: "0.8%", top: "48%", width: "11%" },
  { left: "88%", top: "60%", width: "16%", flip: true },
];

export function Explained() {
  const root = useRef<HTMLElement>(null);
  const isLive = useIsLive(root);
  const [mode, setMode] = useState<RankMode>("points");
  const [announcement, setAnnouncement] = useState("");

  useExplainedMotion(root, isLive);

  const changeMode = (next: RankMode) => {
    if (next === mode) return;
    setMode(next);
    setAnnouncement(`Ranked by ${next}: ${rankSections(next)[0].name} first`);
  };

  return (
    <section ref={root} id="explained" aria-labelledby="explained-title" data-live={isLive || undefined} className="explained">
      <Ticker />
      <div className="explained-stage">
        <div aria-hidden="true" data-explained-clouds className="explained-clouds">
          {CLOUDS.map((cloud) => (
            <CloudShape key={cloud.left} {...cloud} />
          ))}
        </div>
        <div data-explained-row="question" className="explained-row explained-row-question">
          <RowText
            eyebrow="QUESTION 1 · FREE"
            titleId="explained-title"
            lines={[
              "Every option",
              <span key="explained" className="relative inline-block">
                <span data-split>explained.</span>
                <UnderlineScribble className="explained-underline" />
              </span>,
            ]}
            body="Pick an answer. See why each option is right or wrong, with the official source."
          />
          <QuestionPhone />
        </div>
        <div data-explained-row="points" className="explained-row explained-row-points">
          <PointsPhone mode={mode} />
          <RowText
            eyebrow="THE 10-QUESTION CHECK"
            titleId="explained-ranked-title"
            lines={["Ranked by", "points lost."]}
            body="Big sections cost more. We rank them by exam points, not percent."
          >
            <RankToggle mode={mode} onChange={changeMode} />
          </RowText>
        </div>
        <p role="status" className="sr-only">
          {announcement}
        </p>
      </div>
    </section>
  );
}
