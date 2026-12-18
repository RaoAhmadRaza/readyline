"use client";

import "../home/cards.css";
import "./trust.css";
import "./log.css";
import "./responsive.css";
import { useRef } from "react";
import { useIsLive } from "@/lib/useIsLive";
import { UnderlineScribble } from "../hero/CloudScribble";
import { Grain } from "../hero/Grain";
import { monoBold } from "../reading/font";
import { Sky } from "../sky/Sky";
import { ChangelogCard } from "./ChangelogCard";
import { LifecycleStrip } from "./LifecycleStrip";
import { ReleaseWatch } from "./ReleaseWatch";
import { SpecTable } from "./SpecTable";
import { useTrustMotion } from "./useTrustMotion";

export function TrustSection() {
  const root = useRef<HTMLElement>(null);
  const isLive = useIsLive(root);
  useTrustMotion(root);

  return (
    <section ref={root} id="trust" aria-labelledby="trust-title" data-live={isLive || undefined} className={`trust ${monoBold.variable}`}>
      <Sky tone="ice" />
      {/* The colour rises over the cloud white of the section above, with a wave on top. */}
      <div data-flood aria-hidden="true" className="trust-flood">
        <svg data-wave viewBox="0 0 2400 100" preserveAspectRatio="none" className="trust-wave">
          <path d="M0 50C100 0 200 0 300 50S500 100 600 50 800 0 900 50 1100 100 1200 50 1400 0 1500 50 1700 100 1800 50 2000 0 2100 50 2300 100 2400 50V101H0Z" />
        </svg>
      </div>
      <Sky tone="lime" />
      <Grain />
      <div className="trust-layout">
        <div className="trust-method">
          <header data-heading>
            <p data-type className="trust-eyebrow">
              HOW WE MAKE QUESTIONS
            </p>
            <h2 id="trust-title" data-title className="trust-title">
              <span>
                Written by{" "}
                <span className="trust-people">
                  people.
                  <UnderlineScribble className="trust-underline" />
                </span>
              </span>{" "}
              <span>Checked every</span> <span>release.</span>
            </h2>
          </header>
          <SpecTable />
          <LifecycleStrip />
          <div data-cta className="trust-cta">
            <div data-magnetic="10" className="trust-magnet">
              <a href="/method" className="pill trust-button">
                <span className="relative">
                  Read the method{" "}
                  <span aria-hidden="true" className="pill-arrow">
                    →
                  </span>
                </span>
              </a>
            </div>
          </div>
        </div>
        <div className="trust-public">
          <ChangelogCard />
          <ReleaseWatch />
        </div>
      </div>
    </section>
  );
}
