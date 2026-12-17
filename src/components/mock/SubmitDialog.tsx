import { useEffect, useRef, type KeyboardEvent } from "react";
import { warningInWords, type Counts } from "./mockDemo";
import { trapTab } from "./trapTab";

type Props = { counts: Counts; isOpen: boolean; onReview: () => void; onSubmit: () => void; onClose: () => void };

export function SubmitDialog({ counts, isOpen, onReview, onSubmit, onClose }: Props) {
  const dialog = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) dialog.current!.querySelector("button")!.focus({ preventScroll: true });
  }, [isOpen]);

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Escape") onClose();
    trapTab(event);
  };

  return (
    <div className="mock-dialog-slot">
      <div ref={dialog} tabIndex={-1} role="alertdialog" aria-modal="true" aria-label="Submit the mock" aria-describedby="mock-dialog-text" inert={!isOpen} data-open={isOpen || undefined} className="mock-dialog" onKeyDown={onKeyDown}>
        <p id="mock-dialog-text">{warningInWords(counts)}</p>
        <div className="mock-dialog-actions">
          {counts.blank > 0 ? (
            <button type="button" className="mock-outline" onClick={onReview}>
              Review blanks
            </button>
          ) : (
            <button type="button" className="mock-outline" onClick={onClose}>
              Back to grid
            </button>
          )}
          <button type="button" className="pill mock-navy" onClick={onSubmit}>
            Submit anyway
          </button>
        </div>
      </div>
    </div>
  );
}
