import { ChevronUpIcon } from "@/components/mock-exam/icons";
import { SHOW_NAMES, SHOWS, type Show, type View } from "./logic";
import type { ReviewSection } from "./types";

type Props = {
  view: Pick<View, "show" | "section">;
  counts: Record<Show, number>;
  sections: ReviewSection[];
  /** Left out when there is nothing to filter. */
  onChange?: (change: Partial<Pick<View, "show" | "section">>) => void;
};

export const Filters = ({ view, counts, sections, onChange }: Props) => (
  <div className="look-back-filters">
    <div role="group" aria-label="Show" className="look-back-shows">
      {SHOWS.map((show) => (
        <button key={show} type="button" className="look-back-show" aria-pressed={view.show === show} disabled={!onChange} onClick={onChange && (() => onChange({ show }))}>
          {SHOW_NAMES[show]} {counts[show]}
        </button>
      ))}
    </div>
    {onChange && (
      <div className="look-back-section">
        <select aria-label="Section" value={view.section ?? ""} onChange={(event) => onChange({ section: event.target.value || null })}>
          <option value="">All sections</option>
          {sections.map(({ slug, name }) => (
            <option key={slug} value={slug}>
              {name}
            </option>
          ))}
        </select>
        <ChevronUpIcon />
      </div>
    )}
  </div>
);
