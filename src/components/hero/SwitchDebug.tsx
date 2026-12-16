"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import { serializeConfig, type SwitchConfig } from "./switch.logic";

type Point = { x: number; y: number };
type Anchor = {
  get: (c: SwitchConfig) => Point;
  set: (c: SwitchConfig, p: Point) => SwitchConfig;
  resize: (c: SwitchConfig, by: number) => SwitchConfig;
  turn: (c: SwitchConfig, by: number) => SwitchConfig;
};

const round = (value: number) => Math.round(value * 100) / 100;
const lampAnchor = (lamp: "notYet" | "ready"): Anchor => {
  const patch = (c: SwitchConfig, next: Partial<SwitchConfig["lamps"]["ready"]>) => ({
    ...c,
    lamps: { ...c.lamps, [lamp]: { ...c.lamps[lamp], ...next } },
  });
  return {
    get: (c) => c.lamps[lamp],
    set: patch,
    resize: (c, by) => patch(c, { size: round(c.lamps[lamp].size + by) }),
    turn: (c) => c,
  };
};

const ANCHORS: Record<string, Anchor> = {
  leverPivot: {
    get: (c) => c.leverPivot,
    set: (c, leverPivot) => ({ ...c, leverPivot }),
    resize: (c, by) => ({ ...c, lever: { ...c.lever, width: round(c.lever.width + by) } }),
    turn: (c, by) => ({ ...c, leverAngle: { ...c.leverAngle, notYet: round(c.leverAngle.notYet + by) } }),
  },
  "lamps.notYet": lampAnchor("notYet"),
  "lamps.ready": lampAnchor("ready"),
  lcd: {
    get: (c) => c.lcd,
    set: (c, p) => ({ ...c, lcd: { ...c.lcd, ...p } }),
    resize: (c, by) => ({ ...c, lcd: { ...c.lcd, fontSize: round(c.lcd.fontSize + by) } }),
    turn: (c, by) => ({ ...c, lcd: { ...c.lcd, rotate: round(c.lcd.rotate + by) } }),
  },
};

const ARROWS: Record<string, Point> = {
  ArrowLeft: { x: -0.1, y: 0 },
  ArrowRight: { x: 0.1, y: 0 },
  ArrowUp: { x: 0, y: -0.1 },
  ArrowDown: { x: 0, y: 0.1 },
};
const RESIZE: Record<string, number> = { "[": -0.1, "]": 0.1 };
const TURN: Record<string, number> = { ",": -0.5, ".": 0.5 };

/** Alignment tool for ?debug=switch. Loaded only when that flag is present. */
export default function SwitchDebug({ config, onChange }: { config: SwitchConfig; onChange: (c: SwitchConfig) => void }) {
  const overlay = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState("leverPivot");
  const [copyState, setCopyState] = useState("Copy config");
  const code = serializeConfig(config);

  const onKeyDown = (event: KeyboardEvent, name: string) => {
    const anchor = ANCHORS[name];
    const arrow = ARROWS[event.key];
    if (arrow) {
      event.preventDefault();
      const { x, y } = anchor.get(config);
      onChange(anchor.set(config, { x: round(x + arrow.x), y: round(y + arrow.y) }));
    } else if (event.key in RESIZE) onChange(anchor.resize(config, RESIZE[event.key]));
    else if (event.key in TURN) onChange(anchor.turn(config, TURN[event.key]));
  };

  const onPointerMove = (event: PointerEvent, name: string) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const box = overlay.current!.getBoundingClientRect();
    onChange(
      ANCHORS[name].set(config, {
        x: round(((event.clientX - box.left) / box.width) * 100),
        y: round(((event.clientY - box.top) / box.height) * 100),
      }),
    );
  };

  const copy = () =>
    navigator.clipboard.writeText(code).then(
      () => setCopyState("Copied"),
      () => setCopyState("Copy failed: select the text above"),
    );

  return (
    <div ref={overlay} className="absolute inset-0 z-10">
      {Object.entries(ANCHORS).map(([name, anchor]) => {
        const { x, y } = anchor.get(config);
        return (
          <button
            key={name}
            type="button"
            aria-label={`Anchor ${name}`}
            data-active={name === active || undefined}
            className="debug-anchor"
            style={{ left: `${x}%`, top: `${y}%` }}
            onFocus={() => setActive(name)}
            onPointerDown={(event) => {
              event.currentTarget.focus();
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerMove={(event) => onPointerMove(event, name)}
            onKeyDown={(event) => onKeyDown(event, name)}
          />
        );
      })}
      {createPortal(
        <aside className="debug-panel">
          <strong>Switch alignment: {active}</strong>
          <p>Drag a crosshair, or click one and use the arrow keys (0.1%). [ ] changes size, comma and full stop change angle.</p>
          <label>
            Image plan{" "}
            <select
              value={config.plan}
              onChange={(event) => onChange({ ...config, plan: event.target.value as SwitchConfig["plan"] })}
            >
              <option value="layers">layers (Plan A)</option>
              <option value="frames">frames (Plan B)</option>
            </select>
          </label>
          <pre>{code}</pre>
          <button type="button" onClick={copy}>
            {copyState}
          </button>
        </aside>,
        document.body,
      )}
    </div>
  );
}
