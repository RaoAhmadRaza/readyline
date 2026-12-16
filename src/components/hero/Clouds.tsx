export type Cloud = { left: string; top: string; width: string; flip?: boolean };

const FAR: Cloud[] = [
  { left: "83.5%", top: "9.3%", width: "18.5%", flip: true },
  { left: "1.8%", top: "45%", width: "9.6%" },
  { left: "26%", top: "62%", width: "15%" },
];

const NEAR: Cloud[] = [
  { left: "0.2%", top: "10.4%", width: "17.4%" },
  { left: "86.8%", top: "47.7%", width: "12.6%", flip: true },
  { left: "61%", top: "66%", width: "16%", flip: true },
  { left: "-7%", top: "76%", width: "15%" },
];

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

const Layer = ({ clouds, depth, className }: { clouds: Cloud[]; depth: number; className: string }) => (
  <div data-scroll={depth > 6 ? "-70" : "-30"} className={`absolute inset-0 ${className}`}>
    <div data-parallax={depth} className="absolute inset-0">
      {clouds.map((cloud) => (
        <CloudShape key={cloud.left} {...cloud} />
      ))}
    </div>
  </div>
);

export const Clouds = () => (
  <div aria-hidden="true" data-group="clouds" className="pointer-events-none absolute inset-0">
    <Layer clouds={FAR} depth={6} className="opacity-[0.08]" />
    <Layer clouds={NEAR} depth={12} className="opacity-[0.12]" />
  </div>
);
