"use client";

import "./rules.css";
import "./rows.css";
import "./responsive.css";
import { useEffect, useEffectEvent, useRef, useState, type SyntheticEvent } from "react";
import { countMet, exampleMet, leverAt, rules, switchMessage, verdictText, type MetFlags } from "@/data/rules";
import { useIsLive } from "@/lib/useIsLive";
import { Grain } from "../hero/Grain";
import { ReadySwitch } from "../hero/ReadySwitch";
import { switchConfig } from "../hero/switch.config";
import { monoBold } from "../reading/font";
import { Sparks } from "../see-it-work/Sparks";
import { Sky } from "../sky/Sky";
import { RuleRow } from "./RuleRow";
import { RulesCounter } from "./RulesCounter";
import { RulesSticker } from "./RulesSticker";
import { usePlayground } from "./usePlayground";
import { useRulesMotion } from "./useRulesMotion";

const SWITCH_SIZES: [string, string] = ["(max-width: 767px) 86vw, (max-width: 1023px) 70vw, 48vw", "56px"];
const { ready: readyLamp } = switchConfig.lamps;

export function RulesSection() {
  const root = useRef<HTMLElement>(null);
  const isLive = useIsLive(root);
  const [isPlayground, setIsPlayground] = useState(false);
  const [met, setMet] = useState<MetFlags>(exampleMet);
  const [openId, setOpenId] = useState<number>();
  const count = countMet(met);
  const isReady = count === rules.length;

  const { redraw } = usePlayground(root, met);
  const { finishStory } = useRulesMotion(root, { isLive, isPlayground, onRebuild: redraw });

  // Section 6 links to single rules: it goes to #rules and sends the number of the rule to open.
  const openRule = useEffectEvent((event: Event) => {
    const { rule } = (event as CustomEvent<{ rule: number }>).detail;
    if (!rules.some(({ id }) => id === rule)) return;
    setOpenId(rule);
    finishStory();
  });
  useEffect(() => {
    const onOpenRule = (event: Event) => openRule(event);
    window.addEventListener("readyline:open-rule", onOpenRule);
    return () => window.removeEventListener("readyline:open-rule", onOpenRule);
  }, []);

  // Anyone who starts using the section gets its finished state at once.
  const onUse = ({ target }: SyntheticEvent) => (target as Element).closest("button, a") && finishStory();
  const togglePlayground = () => {
    setIsPlayground(!isPlayground);
    setMet(exampleMet);
  };

  return (
    <section ref={root} id="rules" aria-labelledby="rules-title" data-live={isLive || undefined} className={`rules ${monoBold.variable}`} onPointerDownCapture={onUse} onFocusCapture={onUse}>
      <Sky tone="blue" />
      <div data-stage className="rules-stage">
        <header data-rules-text className="rules-title-block">
          <p data-eyebrow className="rules-eyebrow">
            THE READY VERDICT
          </p>
          <h2 id="rules-title" data-title className="rules-title">
            Four rules. <br />
            All public.
          </h2>
        </header>

        <div className="rules-machine">
          <RulesCounter />
          <p aria-live={isPlayground ? "polite" : "off"} className="sr-only">
            {verdictText(met)}
          </p>
          <div data-switch-rise>
            <div data-switch-parallax>
              <div className="rules-float">
                <ReadySwitch
                  lcd={isReady ? "50/60" : "47/60"}
                  position={leverAt(met)}
                  message={switchMessage(met)}
                  refusedLcd={`!${count}/4!`}
                  sizes={SWITCH_SIZES}
                  loading="lazy"
                />
                <div className="rules-sparks" style={{ left: `${readyLamp.x}%`, top: `${readyLamp.y}%` }}>
                  <Sparks count={10} radiusX={54} radiusY={42} length={34} />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div data-rules-text className="rules-body">
          <ol className="rules-list">
            {rules.map((rule, i) => (
              <RuleRow
                key={rule.id}
                rule={rule}
                isMet={met[i]}
                isOpen={openId === rule.id}
                isPlayground={isPlayground}
                onOpen={() => setOpenId(openId === rule.id ? undefined : rule.id)}
                onFlip={() => setMet(met.with(i, !met[i]))}
              />
            ))}
          </ol>
          <RulesSticker isReady={isReady} />
          <button type="button" data-try className="rules-try" onClick={togglePlayground}>
            {isPlayground ? "Back to the example" : "Try the rules"} <span aria-hidden="true">↺</span>
          </button>
        </div>
        <Grain />
      </div>
    </section>
  );
}
