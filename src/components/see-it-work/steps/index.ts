import type { ComponentType } from "react";
import type { Enter } from "../motion/setup";
import { CheckStep, enterCheck } from "./CheckStep";
import { DrillStep, enterDrill } from "./DrillStep";
import { enterMock, MockStep } from "./MockStep";
import { enterPlan, PlanStep } from "./PlanStep";
import { enterReviews, ReviewsStep } from "./ReviewsStep";
import { enterVerdict, VerdictStep } from "./VerdictStep";

export type StepProps = { isActive: boolean };

/** Same order as `demoSteps`. Every panel stays mounted; only the active one is visible. */
export const steps: { id: string; Content: ComponentType<StepProps>; enter: Enter }[] = [
  { id: "check", Content: CheckStep, enter: enterCheck },
  { id: "plan", Content: PlanStep, enter: enterPlan },
  { id: "drill", Content: DrillStep, enter: enterDrill },
  { id: "reviews", Content: ReviewsStep, enter: enterReviews },
  { id: "mock", Content: MockStep, enter: enterMock },
  { id: "verdict", Content: VerdictStep, enter: enterVerdict },
];
