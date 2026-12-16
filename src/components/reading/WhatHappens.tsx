"use client";

import { useRef, useState } from "react";
import { CARTRIDGE_PATH, type CodeSample, type Diagram, type Station } from "@/data/codeSamples";
import { prefersReducedMotion, useGSAP } from "@/lib/motion";
import { playDiagram } from "./motion/diagram";

const Flow = ({ rows }: { rows: Station[][] }) => (
  <div className="reading-flow" data-rows={rows.length}>
    {rows.map((stations) => (
      <div key={stations[0].title} className="reading-flow-row">
        {stations.map(({ title, sub, isStruck, tag }) => (
          <div key={title} data-station data-struck={isStruck} className="reading-station">
            <i data-dot />
            <span data-label>
              <b>{title}</b>
              {sub && <small>{sub}</small>}
              {tag && (
                <em data-tag className="reading-tag">
                  {tag}
                </em>
              )}
            </span>
          </div>
        ))}
        <i data-traveller className="reading-traveller" />
      </div>
    ))}
  </div>
);

const Nest = ({ outer, slot, inner }: Omit<Extract<Diagram, { kind: "nest" }>, "kind">) => (
  <div className="reading-nest">
    <b>{outer}</b>
    <div className="reading-slot">
      <svg>
        <rect data-outline width="100%" height="100%" rx="10" />
      </svg>
      <small>{slot}</small>
      <span data-block className="reading-block">
        {inner}
      </span>
    </div>
  </div>
);

const Chain = ({ target, tag }: { target: number; tag: string }) => (
  <div className="reading-chain">
    {CARTRIDGE_PATH.map((cartridge, i) => (
      <div key={cartridge} data-link={i > 0 && i <= target ? "" : undefined} data-target={i === target || undefined} className="reading-cartridge-link">
        {i > 0 && (
          <span className="reading-rail">
            <i data-rail-fill />
            <i data-rail-head />
          </span>
        )}
        <span data-chip className="reading-chip">
          {cartridge}
          {i === target && (
            <em data-tag className="reading-tag">
              {tag}
            </em>
          )}
        </span>
      </div>
    ))}
  </div>
);

const Drawing = ({ diagram }: { diagram: Diagram }) => {
  if (diagram.kind === "flow") return <Flow rows={diagram.rows} />;
  if (diagram.kind === "nest") return <Nest {...diagram} />;
  return <Chain {...diagram} />;
};

type Props = { sample: CodeSample; correct: number; preview: number | null; isOpen: boolean };

/** The real result of the code, or a dashed "what it would do" version of a wrong answer. */
export function WhatHappens({ sample, correct, preview, isOpen }: Props) {
  const real = useRef<HTMLDivElement>(null);
  const [plays, setPlays] = useState(0);
  const { diagram } = sample.options[correct];
  const ghost = preview === null ? null : sample.options[preview];

  useGSAP(
    () => {
      if (!isOpen || prefersReducedMotion()) return;
      playDiagram(real.current!, diagram.kind, plays === 0 ? 0.45 : 0);
    },
    { dependencies: [isOpen, plays], revertOnUpdate: true },
  );

  return (
    <div className="reading-what">
      <div className="reading-what-clip">
        <div className="reading-what-panel">
          <div aria-hidden="true" className="reading-what-title">
            {ghost ? `Preview: ${ghost.label}` : "What happens"}
          </div>
          <button type="button" className="reading-replay" onClick={() => setPlays(plays + 1)}>
            Replay <span aria-hidden="true">▶</span>
          </button>
          <p className="sr-only">{sample.summary}</p>
          <div aria-hidden="true" className="reading-stage">
            <div ref={real} data-dimmed={ghost !== null || undefined} className="reading-real">
              <Drawing diagram={diagram} />
            </div>
            {ghost && (
              <div key={preview} className="reading-ghost">
                <Drawing diagram={ghost.diagram} />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
