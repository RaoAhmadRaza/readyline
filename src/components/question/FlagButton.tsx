import { FlagMarkIcon } from "./icons";

type Props = {
  isFlagged: boolean;
  /** The flag shows, but can't change. */
  readOnly?: boolean;
  onToggle: () => void;
};

/** Marks a question to come back to. The F key does the same (useCardKeys). */
export function FlagButton({ isFlagged, readOnly, onToggle }: Props) {
  return (
    <button type="button" className="qc-flag" aria-pressed={isFlagged} aria-disabled={readOnly || undefined} onClick={onToggle}>
      <FlagMarkIcon isFilled={isFlagged} />
      {isFlagged ? "Flagged" : "Flag"}
    </button>
  );
}
