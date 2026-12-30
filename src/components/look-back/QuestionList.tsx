import type { Ref } from "react";
import { ChevronUpIcon } from "@/components/mock-exam/icons";
import { CheckIcon, CrossIcon, FlagMarkIcon } from "@/components/question/icons";
import { RichText } from "@/components/question/RichText";
import { stateWords } from "./logic";
import type { ReviewRow, ReviewSection } from "./types";

type Props = {
  ref: Ref<HTMLElement>;
  rows: ReviewRow[];
  sections: ReviewSection[];
  /** The question beside the list. Null on phones, where the list stands alone. */
  open: number | null;
  onOpen: (row: ReviewRow) => void;
};

const MARKS = { right: <CheckIcon />, wrong: <CrossIcon />, blank: "–" };

export const QuestionList = ({ ref, rows, sections, open, onOpen }: Props) => (
  <nav ref={ref} aria-label="Questions" className="look-back-list">
    <ol>
      {rows.map((row) => (
        <li key={row.n}>
          <button type="button" className="look-back-row" data-n={row.n} aria-current={row.n === open || undefined} onClick={() => onOpen(row)}>
            <span className="look-back-number" aria-hidden="true">
              {String(row.n).padStart(2, "0")}
            </span>
            <span className="look-back-mark" data-state={row.state} aria-hidden="true">
              {MARKS[row.state]}
            </span>
            <span className="look-back-words">
              <span className="sr-only">
                Question {row.n}, {stateWords(row.state, row.isFlagged)}.{" "}
              </span>
              <span className="look-back-text">
                <RichText text={row.text} />
              </span>
              <span className="look-back-row-section">{sections.find(({ slug }) => slug === row.section)?.name}</span>
            </span>
            {row.isFlagged && <FlagMarkIcon isFilled />}
            <span className="look-back-chevron">
              <ChevronUpIcon />
            </span>
          </button>
        </li>
      ))}
    </ol>
  </nav>
);
