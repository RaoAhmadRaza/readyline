"use client";

import { showLook } from "@/components/look/lookSettings";
import type { PlanOf } from "@/components/plan-change/types";
import { Choice } from "./Choice";
import type { Settings } from "./types";

const SIZES = [
  { value: "normal", label: "Normal" },
  { value: "large", label: "Large" },
  { value: "larger", label: "Larger" },
] as const;
const MOVEMENT = [
  { value: false, label: "Follow my device" },
  { value: true, label: "Always on" },
] as const;

/** Text size and less movement. Both show at once, on every signed-in page. */
export const Looks = ({ of, settings }: { of: PlanOf; settings: Settings }) => (
  <dl>
    <Choice of={of} name="Text size" setting="textSize" start={settings.textSize} options={SIZES} hint="The page changes at once." onShow={(textSize) => showLook({ textSize })} />
    <Choice of={of} name="Less movement" setting="lessMovement" start={settings.lessMovement} options={MOVEMENT} onShow={(lessMovement) => showLook({ lessMovement })} />
  </dl>
);
