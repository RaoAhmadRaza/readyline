"use client";

import { Tooltip } from "@base-ui/react/tooltip";
import { useEffect, useState } from "react";
import { LinkIcon } from "./icons";
import { useSection } from "./SectionClient";

export const NOTE_MS = 1500;

/** Shown on hover or keyboard focus of the topic title. Copies the page URL with this topic's anchor. */
export function CopyLink({ id, title }: { id: string; title: string }) {
  const { announce } = useSection();
  const [isHovered, setIsHovered] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    if (!note) return;
    const timer = setTimeout(() => setNote(null), NOTE_MS);
    return () => clearTimeout(timer);
  }, [note]);

  const copy = () =>
    navigator.clipboard.writeText(`${window.location.origin}${window.location.pathname}#${id}`).then(
      () => {
        setNote("Link copied");
        announce("Copied");
      },
      () => setNote("Couldn't copy. Use the address bar."),
    );

  return (
    <Tooltip.Root open={isHovered || note !== null} onOpenChange={setIsHovered}>
      <Tooltip.Trigger
        delay={0}
        closeDelay={0}
        render={
          <button type="button" className="gs-copylink" aria-label={`Copy link to ${title}`} onClick={copy}>
            <LinkIcon className="gs-copylink-icon" />
          </button>
        }
      />
      <Tooltip.Portal>
        <Tooltip.Positioner side="top" sideOffset={8}>
          <Tooltip.Popup className="gs-tooltip">{note ?? "Copy link to this topic"}</Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}
