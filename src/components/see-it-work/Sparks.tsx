type Props = { count: number; radiusX: number; radiusY: number; length: number };

/** Short lines pointing away from whatever they sit on. Hidden until `burst` draws them. */
export const Sparks = ({ count, radiusX, radiusY, length }: Props) => (
  <svg aria-hidden="true" className="see-sparks" fill="none" stroke="var(--color-chartreuse)" strokeWidth="5" strokeLinecap="round">
    {Array.from({ length: count }, (_, i) => {
      const angle = ((i + 0.5) / count) * Math.PI * 2;
      const [x, y] = [Math.cos(angle), Math.sin(angle)];
      const at = (extra: number) => [(x * (radiusX + extra)).toFixed(1), (y * (radiusY + extra)).toFixed(1)];
      const [[x1, y1], [x2, y2]] = [at(0), at(length)];
      return <line key={i} data-spark pathLength="1" x1={x1} y1={y1} x2={x2} y2={y2} />;
    })}
  </svg>
);
