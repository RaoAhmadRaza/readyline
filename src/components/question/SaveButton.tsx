import { BookmarkIcon } from "./icons";

type Props = { isSaved: boolean; onToggle: () => void };

/** Keeps a question in Saved questions. The same pill as Flag; the S key does the same (useCardKeys). */
export function SaveButton({ isSaved, onToggle }: Props) {
  return (
    <button type="button" className="qc-flag qc-save" aria-pressed={isSaved} onClick={onToggle}>
      <BookmarkIcon isFilled={isSaved} />
      {isSaved ? "Saved" : "Save"}
    </button>
  );
}
