const CLOUDS = [
  { left: "1%", top: "10%", width: "12.4%", seconds: 62 },
  { left: "87%", top: "4%", width: "10.6%", seconds: 52 },
  { left: "90%", top: "91%", width: "12%", seconds: 70 },
];

/** Flat-bottomed clouds. One path each, so the overlapping puffs never show seams. */
export const SkyClouds = () => (
  <div data-clouds aria-hidden="true" className="see-clouds">
    {CLOUDS.map(({ seconds, ...place }) => (
      <div key={place.left} className="see-cloud" style={{ ...place, animationDuration: `${seconds}s` }}>
        <svg viewBox="0 0 203 86" fill="var(--color-white)">
          <path d="M20 86a20 20 0 0 1-3-39.800A30 30 0 0 1 63 26a42 42 0 0 1 79 2a31 31 0 0 1 40 18.500A20 20 0 0 1 183 86z" />
        </svg>
      </div>
    ))}
  </div>
);
