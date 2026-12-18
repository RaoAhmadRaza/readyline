export type Cloud = { left: string; top: string; width: string; flip?: boolean };

/** One path per cloud: overlapping circles fade as a whole, so no seams show. */
export const CloudShape = ({ left, top, width, flip }: Cloud) => (
  <div data-cloud data-intro className="absolute" style={{ left, top, width }}>
    <svg viewBox="0 0 267 108" className="block w-full" fill="currentColor">
      <g transform={flip ? "translate(267 0) scale(-1 1)" : undefined}>
        <rect y="60" width="267" height="48" rx="24" />
        <circle cx="62" cy="70" r="35" />
        <circle cx="130" cy="54" r="54" />
        <circle cx="200" cy="72" r="36" />
      </g>
    </svg>
  </div>
);
