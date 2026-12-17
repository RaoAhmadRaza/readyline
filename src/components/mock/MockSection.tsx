"use client";

import "../reading/question.css";
import "./mock.css";
import "./grid.css";
import "./overlays.css";
import "./responsive.css";
import { useRef, useState } from "react";
import { useIsLive } from "@/lib/useIsLive";
import { CloudShape } from "../hero/Clouds";
import { Grain } from "../hero/Grain";
import { monoBold } from "../reading/font";
import { MockCopy } from "./MockCopy";
import { MockPanel } from "./MockPanel";
import { useMockDemo } from "./useMockDemo";
import { useMockMotion } from "./useMockMotion";

export function MockSection() {
  const root = useRef<HTMLElement>(null);
  const isLive = useIsLive(root);
  const [hasStarted, setHasStarted] = useState(false);
  const demo = useMockDemo(root, hasStarted && isLive);
  const { connection, notice } = demo.state;
  useMockMotion(root, setHasStarted);

  return (
    <section ref={root} id="full-mock" aria-labelledby="mock-title" data-live={isLive || undefined} className={`mock ${monoBold.variable}`}>
      <div aria-hidden="true" className="mock-clouds">
        {["top", "bottom"].map((place) => (
          <div key={place} data-mock-cloud={place} className="mock-cloud">
            <div className="mock-cloud-drift">
              <CloudShape left="0" top="0" width="100%" />
            </div>
          </div>
        ))}
      </div>
      <div className="mock-layout">
        <MockCopy state={demo.state} onToggleConnection={() => connection !== "reconnecting" && demo.send({ type: "connection", to: connection === "online" ? "offline" : "reconnecting" })} />
        {/* One wrapper each for scrolling, the entrance and the pointer. */}
        <div data-slot className="mock-slot">
          <div data-panel-scroll>
            <div data-panel-intro>
              <div data-panel-tilt>
                <div data-panel-shadow className="mock-shadow" />
                <MockPanel {...demo} />
              </div>
            </div>
          </div>
        </div>
      </div>
      <Grain />
      <p role="status" className="sr-only">
        {notice}
      </p>
    </section>
  );
}
