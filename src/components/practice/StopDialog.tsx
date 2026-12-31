"use client";

import { Dialog } from "@base-ui/react/dialog";
import { useRef } from "react";

type Props = { isOpen: boolean; onKeepGoing: () => void; onStop: () => void };

export function StopDialog({ isOpen, onKeepGoing, onStop }: Props) {
  const keepGoing = useRef<HTMLButtonElement>(null);
  return (
    <Dialog.Root open={isOpen} onOpenChange={(open) => !open && onKeepGoing()}>
      <Dialog.Portal>
        <Dialog.Backdrop className="practice-backdrop" />
        <Dialog.Popup
          className="practice-dialog"
          initialFocus={keepGoing}
          // The Enter that opened this may still be held down: it must not press anything here.
          onKeyDown={(event) => event.repeat && (event.key === "Enter" || event.key === " ") && event.preventDefault()}
        >
          <Dialog.Title className="practice-dialog-title">Stop here?</Dialog.Title>
          <Dialog.Description className="practice-dialog-text">Your place is kept.</Dialog.Description>
          <div className="practice-dialog-actions">
            <button type="button" className="practice-dialog-stop" onClick={onStop}>
              Stop
            </button>
            <button ref={keepGoing} type="button" className="qc-primary" onClick={onKeepGoing}>
              Keep going
            </button>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
