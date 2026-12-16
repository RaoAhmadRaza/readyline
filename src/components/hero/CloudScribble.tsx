/** Marker-ink cloud around "feeling.": six round puffs drawn as one closed stroke. */
export const CloudScribble = () => (
  <svg data-scribble data-intro viewBox="0 0 406 246" className="hero-scribble" fill="none">
    <path
      data-scribble-path
      d="M26 128A49.6 49.6 0 0 1 108 98A85 85 0 0 1 165 106A65 65 0 0 1 285 69A76.7 76.7 0 0 1 332 212A72.8 72.8 0 0 1 224 208A71.6 71.6 0 0 1 112 206A63.3 63.3 0 0 1 26 128Z"
      stroke="var(--color-chartreuse)"
      strokeWidth="9"
      strokeLinejoin="round"
      strokeLinecap="round"
    />
  </svg>
);

/** The same marker, used as an underline. Stretches to its word and overshoots both ends. */
export const UnderlineScribble = ({ className }: { className: string }) => (
  <svg data-underline viewBox="0 0 400 34" className={className} fill="none" aria-hidden="true">
    <path
      data-underline-path
      d="M6 20C70 10 150 7 226 10C290 12 345 11 394 8C330 15 250 17 178 20C150 21 120 23 98 27C150 24 205 24 258 25"
      stroke="var(--color-chartreuse)"
      strokeWidth="13"
      strokeLinejoin="round"
      strokeLinecap="round"
    />
  </svg>
);
