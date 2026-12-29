"use client";

import { Dialog } from "@base-ui/react/dialog";
import { useRef } from "react";
import { NOT_SENT } from "./MockStrip";
import { reviewTitle } from "./logic";

type FinishDialogProps = {
  isOpen: boolean;
  total: number;
  blank: number[];
  flagged: number[];
  sending: "idle" | "sending" | "retrying";
  onGo: (n: number) => void;
  onSubmit: () => void;
  onClose: () => void;
  focusAfter: () => HTMLElement | null;
};

export function FinishDialog({ isOpen, total, blank, flagged, sending, onGo, onSubmit, onClose, focusAfter }: FinishDialogProps) {
  const keepWorking = useRef<HTMLButtonElement>(null);
  const hasChosen = useRef(false);
  const go = (n: number) => {
    hasChosen.current = true;
    onGo(n);
  };
  const isBusy = sending !== "idle";

  return (
    <Dialog.Root
      open={isOpen}
      onOpenChange={(open) => !open && onClose()}
      onOpenChangeComplete={(open) => {
        if (open) hasChosen.current = false;
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="mock-exam-backdrop" />
        <Dialog.Popup
          className="mock-exam-review"
          initialFocus={keepWorking}
          finalFocus={() => (hasChosen.current ? (focusAfter() ?? true) : true)}
          // The Enter that opened this may still be held down: it must not press anything here.
          onKeyDown={(event) => event.repeat && (event.key === "Enter" || event.key === " ") && event.preventDefault()}
        >
          <Dialog.Title className="mock-exam-review-title">{reviewTitle(total, blank.length, flagged.length)}</Dialog.Title>
          {(blank.length > 0 || flagged.length > 0) && (
            <div className="mock-exam-review-go">
              {blank.length > 0 && (
                <button type="button" className="mock-exam-pill mock-exam-outline" onClick={() => go(blank[0])}>
                  Go to blank
                </button>
              )}
              {flagged.length > 0 && (
                <button type="button" className="mock-exam-pill mock-exam-outline" onClick={() => go(flagged[0])}>
                  Go to flagged
                </button>
              )}
            </div>
          )}
          <button
            type="button"
            className="mock-exam-pill mock-exam-mint mock-exam-submit"
            aria-disabled={isBusy || undefined}
            aria-busy={isBusy || undefined}
            onClick={() => !isBusy && onSubmit()}
          >
            Submit my mock
          </button>
          <p role="status" className="mock-exam-not-sent">
            {sending === "retrying" && NOT_SENT}
          </p>
          <button ref={keepWorking} type="button" className="mock-exam-keep" onClick={onClose}>
            Keep working
          </button>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
