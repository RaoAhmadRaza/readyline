import { AlertIcon, CheckIcon } from "@/components/contact/icons";
import type { RowStatus } from "./useRowSave";

/** "Saved" or "Couldn't save" beside what was changed. The live region is always there, so it is announced. */
export const SaveNote = ({ status, onRetry }: { status: RowStatus; onRetry?: () => void }) => (
  <span role="status" className="account-note">
    {status === "saved" && (
      <span className="account-saved">
        <CheckIcon /> Saved
      </span>
    )}
    {status === "failed" && (
      <span className="account-failed">
        <AlertIcon />
        <span>
          <b>Couldn&apos;t save.</b>{" "}
          <button type="button" className="account-link" onClick={onRetry}>
            Try again
          </button>
        </span>
      </span>
    )}
  </span>
);
