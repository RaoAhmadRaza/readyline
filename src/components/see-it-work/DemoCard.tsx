"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { demoSteps } from "./demoSteps";
import { ExampleSticker } from "./ExampleSticker";
import { steps } from "./steps";

type Tip = { step: number; text: string; x: number; y: number };

/** One tooltip for the whole card: any element with `data-tip` shows its text on hover or tap. */
function useTip(step: number) {
  const frame = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState<Tip>();
  const [isShown, setIsShown] = useState(false);

  // A tapped tooltip stays until the next press somewhere else; a mouse press always closes it.
  useEffect(() => {
    const onPress = ({ target, pointerType }: globalThis.PointerEvent) => {
      if (pointerType === "mouse" || !(target as Element).closest("[data-tip]")) setIsShown(false);
    };
    document.addEventListener("pointerdown", onPress);
    return () => document.removeEventListener("pointerdown", onPress);
  }, []);

  const onPointerLeave = ({ pointerType }: PointerEvent) => pointerType === "mouse" && setIsShown(false);
  const onPointerOver = ({ target, buttons, pointerType }: PointerEvent) => {
    const isDragging = buttons > 0 && pointerType === "mouse";
    const source = isDragging ? null : (target as Element).closest("[data-tip]");
    setIsShown(source !== null);
    if (!source) return;
    const box = source.getBoundingClientRect();
    const card = frame.current!.getBoundingClientRect();
    setTip({ step, text: source.getAttribute("data-tip")!, x: box.left + box.width / 2 - card.left, y: box.top - card.top });
  };
  return { frame, tip, isShown: isShown && tip?.step === step, onPointerOver, onPointerLeave };
}

export function DemoCard({ step }: { step: number }) {
  const { frame, tip, isShown, onPointerOver, onPointerLeave } = useTip(step);

  return (
    <div data-card className="see-card-slot">
      <div data-card-intro>
        <div data-tilt>
          <div ref={frame} className="see-card" onPointerOver={onPointerOver} onPointerLeave={onPointerLeave}>
            <div className="see-header">
              <div data-labels className="see-labels">
                {demoSteps.map(({ id, header }, i) => (
                  <p key={id} data-step-label data-active={i === step || undefined} className="see-label">
                    B2C COMMERCE DEVELOPER · {header}
                  </p>
                ))}
              </div>
            </div>
            <div className="see-body">
              <div data-swipe>
                <div data-panels className="see-panels">
                  {steps.map(({ id, Content }, i) => (
                    <div
                      key={id}
                      role="tabpanel"
                      id={`see-panel-${id}`}
                      aria-labelledby={`see-tab-${id}`}
                      inert={i !== step}
                      data-panel
                      data-active={i === step || undefined}
                      className="see-panel"
                    >
                      <Content isActive={i === step} />
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <ExampleSticker />
            <div aria-hidden="true" data-shown={isShown || undefined} className="see-tip" style={{ translate: tip && `${tip.x}px ${tip.y}px` }}>
              {tip?.text}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
