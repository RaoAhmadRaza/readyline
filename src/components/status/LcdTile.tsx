export type LcdValue = "404" | "Err" | "---";

/** A small calculator screen. Decoration: the heading and the page title carry the meaning. */
export const LcdTile = ({ value }: { value: LcdValue }) => (
  <div aria-hidden="true" className="status-lcd">
    <span className="status-lcd-value">{value}</span>
  </div>
);
