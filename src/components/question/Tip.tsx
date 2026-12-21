"use client";

import { Tooltip } from "@base-ui/react/tooltip";
import type { ReactElement } from "react";

type Props = { label: string; children: ReactElement; open?: boolean; disabled?: boolean };

/** A Base UI tooltip around one trigger. Pass `open` to control it (the "Copied" note). */
export function Tip({ label, children, open, disabled }: Props) {
  return (
    <Tooltip.Root open={open} disabled={disabled}>
      <Tooltip.Trigger delay={200} render={children} />
      <Tooltip.Portal>
        <Tooltip.Positioner sideOffset={8}>
          <Tooltip.Popup className="qc-tooltip">{label}</Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}
