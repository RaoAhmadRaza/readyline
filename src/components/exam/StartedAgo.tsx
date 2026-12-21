"use client";

import { Tooltip } from "@base-ui/react/tooltip";
import { useState } from "react";

/**
 * "2 days ago", with the exact local date and time on hover, focus or tap. The banner script fills the text,
 * dateTime and data-exact before first paint; the tooltip reads data-exact when it opens.
 */
export function StartedAgo() {
  const [exact, setExact] = useState("");
  const [isOpen, setIsOpen] = useState(false);

  const change = (open: boolean) => {
    // One banner per page, so one trigger.
    if (open) setExact(document.querySelector<HTMLElement>("[data-rl-time]")?.dataset.exact ?? "");
    setIsOpen(open);
  };

  return (
    <Tooltip.Root open={isOpen} onOpenChange={change}>
      <Tooltip.Trigger
        delay={200}
        closeOnClick={false}
        // Touch has no hover: a tap opens it.
        onClick={() => change(true)}
        render={<time tabIndex={0} data-rl-time className="exam-banner-ago" suppressHydrationWarning />}
      >
        <span data-rl="ago" suppressHydrationWarning>
          today
        </span>
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Positioner sideOffset={8}>
          <Tooltip.Popup className="qc-tooltip exam-tooltip">{exact}</Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}
