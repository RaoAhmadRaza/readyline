import { useRef } from "react";
import { prefersReducedMotion } from "@/lib/motion";
import { ReadySwitch } from "../hero/ReadySwitch";
import { usePeel } from "../hero/Sticker";
import { switchConfig } from "../hero/switch.config";
import { burst } from "../see-it-work/motion/enter";
import { Sparks } from "../see-it-work/Sparks";
import { END_SCORE, TOTAL } from "./final.logic";

const SWITCH_SIZES: [string, string] = ["(max-width: 767px) 88vw, (max-width: 1023px) 72vw, 50vw", "72px"];
const SPARK_PAUSE_MS = 1000;
const REST = 8;
const PEELED = 2;
const { ready } = switchConfig.lamps;
const atLamp = { left: `${ready.x}%`, top: `${ready.y}%` };

/** The hero's switch at READY. One wrapper each for the thunk and the float, so they never share a transform. */
export function FinalSwitchStage() {
  const sparks = useRef<HTMLDivElement>(null);
  const lastBurst = useRef(-SPARK_PAUSE_MS);
  const peel = usePeel(REST, PEELED);

  const celebrate = ({ timeStamp }: { timeStamp: number }) => {
    if (timeStamp - lastBurst.current < SPARK_PAUSE_MS || prefersReducedMotion()) return;
    lastBurst.current = timeStamp;
    burst(sparks.current!);
  };

  return (
    <div data-switch className="final-switch">
      <div data-thunk>
        <div className="final-float">
          <ReadySwitch lcd={`${END_SCORE}/${TOTAL}`} position={1} message="Nope. You earned this one." stillReady="Still ready." sizes={SWITCH_SIZES} loading="lazy" />
          {/* An extra for the mouse and touch. The switch button above already says everything. */}
          <div aria-hidden="true" className="final-lamp" style={atLamp} onClick={celebrate} />
          <div ref={sparks} className="final-sparks" style={atLamp}>
            <Sparks count={12} radiusX={50} radiusY={38} length={34} />
          </div>
          <div aria-hidden="true" data-slap className="final-sticker-slot">
            <div className="final-sticker" {...peel}>
              4 of 4 rules
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
