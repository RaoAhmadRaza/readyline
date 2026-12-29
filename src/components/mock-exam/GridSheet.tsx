"use client";

import { Dialog } from "@base-ui/react/dialog";
import { useRef, type ComponentProps } from "react";
import { useSheetDrag } from "@/components/report/useSheet";
import { CloseIcon } from "./icons";
import { MockGrid } from "./MockGrid";

type GridSheetProps = ComponentProps<typeof MockGrid> & {
  isOpen: boolean;
  onClose: () => void;
  /** Where the focus goes after choosing a question; without a choice it goes back to the button. */
  focusAfter: () => HTMLElement | null;
};

/** The question grid on phones and tablets, up from "23 of 60". */
export function GridSheet({ isOpen, onClose, focusAfter, onGo, ...grid }: GridSheetProps) {
  const popup = useRef<HTMLDivElement>(null);
  const hasChosen = useRef(false);
  const drag = useSheetDrag(popup, () => {
    onClose();
    return true;
  });

  return (
    <Dialog.Root
      open={isOpen}
      onOpenChange={(open) => !open && onClose()}
      onOpenChangeComplete={(open) => {
        if (open) hasChosen.current = false;
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="mock-exam-backdrop mock-exam-sheet-backdrop" />
        <Dialog.Popup
          ref={popup}
          className="mock-exam-sheet"
          initialFocus={() => popup.current?.querySelector<HTMLElement>("[aria-current]") ?? true}
          finalFocus={() => (hasChosen.current ? (focusAfter() ?? true) : true)}
        >
          <div className="mock-exam-sheet-head" {...drag}>
            <span className="mock-exam-handle" aria-hidden="true" />
            {/* Names the sheet. Not a heading: the card already has this one. */}
            <Dialog.Title render={<p />} className="mock-exam-sheet-title">
              Question {grid.current} of {grid.total}
            </Dialog.Title>
          </div>
          <Dialog.Close className="mock-exam-close" aria-label="Close">
            <CloseIcon />
          </Dialog.Close>
          <div className="mock-exam-sheet-body">
            <MockGrid
              {...grid}
              onGo={(n) => {
                hasChosen.current = true;
                onGo(n);
              }}
            />
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
