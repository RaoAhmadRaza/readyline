"use client";

import "./app-dialog.css";
import { Dialog } from "@base-ui/react/dialog";
import { useLayoutEffect, useRef, type ReactNode, type RefObject } from "react";

type AppDialogProps = {
  title: string;
  /** The first question in the dialog already is its visible title. */
  isTitleHidden?: boolean;
  isOpen: boolean;
  /** While something is being sent the dialog stays. */
  isBusy?: boolean;
  onClose: () => void;
  initialFocus?: RefObject<HTMLElement | null>;
  children: ReactNode;
};

/** The dialog of the calm app pages: Account (23) and My plan (22). Focus goes back to the button that opened it. */
export function AppDialog({ title, isTitleHidden, isOpen, isBusy, onClose, initialFocus, children }: AppDialogProps) {
  // Next keeps the page in memory after a link in the dialog: Back must not find the dialog open.
  const close = useRef(onClose);
  useLayoutEffect(() => {
    close.current = onClose;
  });
  useLayoutEffect(() => () => close.current(), []);

  return (
    <Dialog.Root open={isOpen} onOpenChange={(next) => !next && !isBusy && onClose()}>
      <Dialog.Portal>
        <Dialog.Backdrop className="app-dialog-backdrop" />
        <Dialog.Popup
          className="app-dialog"
          initialFocus={initialFocus}
          // The Enter that opened this may still be held down: it must not press anything here.
          onKeyDown={(event) => event.repeat && event.key === "Enter" && event.preventDefault()}
        >
          <Dialog.Title className="app-dialog-title" data-hidden={isTitleHidden || undefined}>
            {title}
          </Dialog.Title>
          {children}
          <Dialog.Close className="app-dialog-close" aria-label="Close" aria-disabled={isBusy || undefined}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </Dialog.Close>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
