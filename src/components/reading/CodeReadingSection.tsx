"use client";

import "./reading.css";
import "./editor.css";
import "./question.css";
import "./diagram.css";
import "./responsive.css";
import { useRef, useState } from "react";
import { codeSamples, DEFAULT_SAMPLE } from "@/data/codeSamples";
import { Grain } from "../hero/Grain";
import { CodeEditor } from "./CodeEditor";
import { CodeQuestion } from "./CodeQuestion";
import { monoBold } from "./font";
import { OnlySticker } from "./OnlySticker";
import { SampleTabs, tabId } from "./SampleTabs";
import { useKeepHeight } from "./useKeepHeight";
import { useReadingMotion } from "./useReadingMotion";
import { useWalkthrough } from "./useWalkthrough";

const PANEL_ID = "reading-panel";

const NightCloud = ({ place, rise }: { place: "right" | "left"; rise: number }) => (
  <div data-scroll-cloud={rise} className={`reading-cloud reading-cloud-${place}`}>
    <svg data-drift viewBox="0 0 267 108">
      <rect y="60" width="267" height="48" rx="24" />
      <circle cx="68" cy="70" r="35" />
      <circle cx="143" cy="54" r="54" />
      <circle cx="222" cy="76" r="32" />
    </svg>
  </div>
);

export function CodeReadingSection() {
  const root = useRef<HTMLElement>(null);
  const slot = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);

  const [tab, setTab] = useState(DEFAULT_SAMPLE);
  // The chip changes at once; the card follows when the old sample has left. `run` gives each arrival fresh elements.
  const [shown, setShown] = useState({ index: DEFAULT_SAMPLE, run: 0 });
  const [picked, setPicked] = useState<number | null>(null);
  const [canHint, setCanHint] = useState(true);

  const sample = codeSamples[shown.index];
  const walk = useWalkthrough(sample.notes);
  const { swapOut } = useReadingMotion(root, shown.run);
  useKeepHeight(slot, card);

  const reset = () => {
    setPicked(null);
    walk.stop();
  };

  const selectTab = (index: number) => {
    setTab(index);
    reset();
    swapOut(() => {
      reset(); // the old question can still be clicked while it fades
      setShown(({ run }) => ({ index, run: run + 1 }));
    });
  };

  return (
    <section ref={root} id="code-reading" aria-labelledby="code-reading-title" className={`reading ${monoBold.variable}`}>
      <div aria-hidden="true" className="reading-sky">
        <NightCloud place="right" rise={30} />
        <NightCloud place="left" rise={60} />
      </div>

      <div className="reading-grid">
        <div className="reading-intro">
          <p className="reading-eyebrow">
            <span data-eyebrow>CODE READING · B2C</span>
            <span aria-hidden="true" data-eyebrow-caret className="reading-caret" />
          </p>
          <h2 id="code-reading-title" aria-label="Read code like the exam does." className="reading-title">
            <span aria-hidden="true" data-split>
              Read code like
            </span>
            <span aria-hidden="true" data-split>
              the exam does.
            </span>
          </h2>
          <p data-copy className="reading-copy-text">
            Most of the B2C exam is code and data. Practise reading it.
          </p>
          <SampleTabs selected={tab} panelId={PANEL_ID} onSelect={selectTab} />
        </div>

        <div ref={slot} className="reading-slot-card">
          <div data-scroll-card className="reading-perspective">
            <div ref={card} data-tilt id={PANEL_ID} role="tabpanel" aria-labelledby={tabId(tab)} className="reading-card">
              <div data-editor className="reading-editor">
                <CodeEditor
                  key={shown.run}
                  sample={sample}
                  isUnlocked={picked !== null}
                  canHint={canHint}
                  onHintSeen={() => setCanHint(false)}
                  walk={walk}
                />
                <div aria-hidden="true" data-spotlight className="reading-spotlight">
                  <i />
                </div>
              </div>
              <div className="reading-drawer-clip">
                <div data-drawer className="reading-drawer">
                  <CodeQuestion key={shown.run} sample={sample} picked={picked} onPick={setPicked} onReset={reset} />
                </div>
              </div>
              <OnlySticker />
            </div>
          </div>
        </div>
      </div>
      <Grain />
    </section>
  );
}
