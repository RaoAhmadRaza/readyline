type Props = {
  /** "!" is a blank cell. GSAP rewrites the digits, so keep this constant. */
  value: string;
  /** What a screen reader hears instead of the segments. */
  label: string;
  className?: string;
};

const GAPS: Record<string, string> = { "/": "lcd-slash", ":": "see-colon" };

const Cells = ({ text }: { text: string }) =>
  [...text].map((char, i) => (GAPS[char] ? <i key={i} className={GAPS[char]} /> : <span key={i}>{char}</span>));

/** Seven-segment display of any length. The hero's Lcd is fixed at "47/60"; this one shares its slash and digit writer. */
export const Readout = ({ value, label, className = "see-panel-lcd" }: Props) => (
  <span data-readout className={`see-lcd ${className}`}>
    <span aria-hidden="true" className="see-lcd-ghost">
      <Cells text={value.replace(/[^/:]/g, "8")} />
    </span>
    <span aria-hidden="true" data-lcd-ink className="see-lcd-ink">
      <Cells text={value} />
    </span>
    <span className="sr-only">{label}</span>
  </span>
);
