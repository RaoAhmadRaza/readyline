"use client";

import { Dialog } from "@base-ui/react/dialog";

type Props = { questionRef: string | null; onClose: () => void };

/** Stand-in until the report dialog (screen 15) is built. */
export function ReportDialogStub({ questionRef, onClose }: Props) {
  return (
    <Dialog.Root open={questionRef !== null} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <Dialog.Portal>
        <Dialog.Backdrop className="qc-backdrop" />
        <Dialog.Popup className="qc-popup qc-dialog">
          <Dialog.Title className="qc-dialog-title">Report {questionRef}</Dialog.Title>
          <Dialog.Description className="qc-dialog-text">
            The report form arrives with screen 15. Until then, this only confirms the button works.
          </Dialog.Description>
          <Dialog.Close className="qc-primary qc-dialog-close">Close</Dialog.Close>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
