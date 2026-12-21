"use client";

import { Dialog } from "@base-ui/react/dialog";
import { useRef, useState, type MouseEvent } from "react";
import { CheckIcon, CrossIcon } from "@/components/question/icons";
import { ListIcon, PrinterIcon } from "./icons";
import { useSection } from "./SectionClient";

/** The topic list, with the current topic and this device's ✓/✗. Links jump at once (no smooth scrolling). */
function ContentsList({ onPick }: { onPick?: (event: MouseEvent, id: string) => void }) {
  const { topics, current, marks } = useSection();
  return (
    <ol className="gs-toc">
      {topics.map(({ id, title, check }) => {
        const isCurrent = id === current.id;
        const mark = check ? marks[check] : undefined;
        return (
          <li key={id}>
            <a href={`#${id}`} aria-current={isCurrent ? "location" : undefined} onClick={onPick && ((event) => onPick(event, id))}>
              <span className="gs-toc-dot" aria-hidden="true" />
              <span className="gs-toc-title">{title}</span>
              {/* Always there, so a mark appearing never moves the title. */}
              <span className="gs-toc-mark" data-mark={mark}>
                {mark === "right" && <CheckIcon />}
                {mark === "wrong" && <CrossIcon />}
                {mark && <span className="sr-only">{mark === "right" ? ", answered correctly" : ", answered incorrectly"}</span>}
              </span>
            </a>
          </li>
        );
      })}
    </ol>
  );
}

/** Desktop: the sticky left column. */
export function ContentsNav() {
  return (
    <nav aria-label="On this page" className="gs-nav">
      <p className="gs-label" aria-hidden="true">
        Contents
      </p>
      <ContentsList />
      <hr className="gs-nav-rule" />
      <button type="button" className="gs-print" onClick={() => window.print()}>
        <PrinterIcon className="gs-print-icon" />
        Print this section
      </button>
    </nav>
  );
}

/** Phone and high zoom: a button under the H1 opens the same list in a bottom sheet. */
export function ContentsSheet() {
  const { current } = useSection();
  const [isOpen, setIsOpen] = useState(false);
  /** The topic tapped in the sheet: the jump waits until the sheet has closed and unlocked scrolling. */
  const jumpTo = useRef<string | null>(null);

  const pick = (event: MouseEvent, id: string) => {
    event.preventDefault();
    jumpTo.current = id;
    setIsOpen(false);
  };

  const afterClose = (open: boolean) => {
    const id = jumpTo.current;
    if (open || !id) return;
    // After the sheet's unmount and its focus return (which reads jumpTo), so nothing takes focus back from the title.
    setTimeout(() => {
      jumpTo.current = null;
      // A new hash triggers the arrival (scroll, focus, highlight); the same hash again needs the event by hand.
      if (window.location.hash === `#${id}`) window.dispatchEvent(new HashChangeEvent("hashchange"));
      else window.location.hash = id;
    }, 0);
  };

  return (
    <Dialog.Root open={isOpen} onOpenChange={setIsOpen} onOpenChangeComplete={afterClose}>
      <Dialog.Trigger className="gs-contents-btn">
        <ListIcon className="gs-contents-icon" />
        Contents
        <span className="gs-contents-current">· {current.title}</span>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="gs-sheet-backdrop" />
        {/* After a topic is tapped, focus goes to that topic's title (the arrival), not back to the button. */}
        <Dialog.Popup className="gs-sheet" finalFocus={() => jumpTo.current === null}>
          <span className="gs-sheet-handle" aria-hidden="true" />
          <Dialog.Title className="gs-label gs-sheet-title">Contents</Dialog.Title>
          <ContentsList onPick={pick} />
          <Dialog.Close className="gs-sheet-close">Close</Dialog.Close>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
