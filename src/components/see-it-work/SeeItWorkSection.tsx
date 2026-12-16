"use client";

import "./see-it-work.css";
import "./steps.css";
import "./verdict.css";
import "./responsive.css";
import { useRef } from "react";
import { Grain } from "../hero/Grain";
import { DemoCard } from "./DemoCard";
import { SkyClouds } from "./SkyClouds";
import { StepTabs } from "./StepTabs";
import { useTour } from "./useTour";

export function SeeItWorkSection() {
  const root = useRef<HTMLElement>(null);
  const { notice, select, step } = useTour(root);

  return (
    <section ref={root} id="see-it-work" aria-labelledby="see-title" className="see">
      <SkyClouds />
      <div data-stage className="see-stage">
        <h2 id="see-title" data-title className="see-title">
          See it work, start to finish.
        </h2>
        <StepTabs step={step} onSelect={select} />
        <DemoCard step={step} />
        <Grain />
      </div>
      <p role="status" className="sr-only">
        {notice}
      </p>
    </section>
  );
}
