import { AlertIcon, CheckIcon } from "@/components/contact/icons";
import type { Part, SaveState } from "./useSave";

type SaveLineProps = { state: SaveState; part: Part; onRetry: () => void };

/** "Saved" or "Couldn't save", right under what was changed. The live region is always there, so it is announced. */
export function SaveLine({ state, part, onRetry }: SaveLineProps) {
  const status = state?.part === part ? state.status : null;
  return (
    <div role="status" className="exam-day-save">
      {status === "saved" && (
        <p className="exam-day-saved">
          <CheckIcon /> Saved
        </p>
      )}
      {status === "failed" && (
        <p className="exam-day-failed">
          <AlertIcon />
          <span>
            <b>Couldn&apos;t save.</b>{" "}
            <button type="button" className="exam-day-link" onClick={onRetry}>
              Try again
            </button>
          </span>
        </p>
      )}
    </div>
  );
}
