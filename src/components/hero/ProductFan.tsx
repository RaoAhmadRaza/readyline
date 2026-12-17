import type { ReactNode } from "react";
import type { Exam } from "@/data/exams";
import { FlipCard } from "./cards/FlipCard";
import { QuestionCard } from "./cards/QuestionCard";
import { ReviewsCard } from "./cards/ReviewsCard";
import { TimerCard } from "./cards/TimerCard";
import { ReadySwitch } from "./ReadySwitch";

type SlotProps = { name: string; depth: number; scroll: number; isDecorative?: boolean; children: ReactNode };

/** One wrapper per motion source (scroll, pointer, float, intro/hover), so they never fight over a transform. */
const Slot = ({ name, depth, scroll, isDecorative = true, children }: SlotProps) => (
  <div data-slot={name} className={`fan-slot fan-${name}`} aria-hidden={isDecorative || undefined}>
    <div data-scroll={scroll}>
      <div data-parallax={depth}>
        <div data-float>
          <div data-card data-intro className="fan-card">
            {children}
          </div>
        </div>
      </div>
    </div>
  </div>
);

export const ProductFan = ({ exam, isLive, isDebug }: { exam: Exam; isLive: boolean; isDebug: boolean }) => (
  <div data-group="fan" className="fan">
    <div className="fan-stage">
      <Slot name="question" depth={14} scroll={-140}>
        <QuestionCard />
      </Slot>
      <Slot name="code" depth={14} scroll={-90}>
        <FlipCard variant={exam.card2} />
      </Slot>
      <Slot name="switch" depth={8} scroll={-40} isDecorative={false}>
        <ReadySwitch
          lcd={exam.lcd}
          message={`Not yet. ${exam.weakSection} is under 60%.`}
          tip={
            <a href="#rules" className="mt-0.5 block py-2.5 text-chartreuse underline decoration-2 underline-offset-4">
              See the four rules <span aria-hidden="true">↓</span>
            </a>
          }
          isDebug={isDebug}
        />
      </Slot>
      <Slot name="reviews" depth={14} scroll={-60}>
        <ReviewsCard count={exam.reviewsDue} />
      </Slot>
      <Slot name="timer" depth={14} scroll={-120}>
        <TimerCard seconds={exam.timer} isLive={isLive} />
      </Slot>
    </div>
  </div>
);
