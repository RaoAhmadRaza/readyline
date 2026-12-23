"use client";

import { Tooltip } from "@base-ui/react/tooltip";

type Props = {
  value: string | number | null;
  /** What is missing, e.g. "Company legal name". */
  name: string;
  /** Table cells say only "To confirm"; prose says the name. */
  isInCell?: boolean;
};

/**
 * A value from config, or, while it is undecided, a dashed "to confirm" pill. Only pre-launch builds can show one:
 * the launch build fails while any value is still null.
 */
export function Tbc({ value, name, isInCell = false }: Props) {
  if (value !== null) return <>{value}</>;
  return (
    <Tooltip.Root>
      <Tooltip.Trigger
        delay={0}
        closeDelay={0}
        render={
          <button type="button" className="lg-tbc" aria-label={`${name}: to confirm`}>
            {isInCell ? "To confirm" : name}
          </button>
        }
      />
      <Tooltip.Portal>
        <Tooltip.Positioner side="top" sideOffset={8}>
          <Tooltip.Popup className="tp-tooltip">{name}: set in src/config/legal.ts</Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}
