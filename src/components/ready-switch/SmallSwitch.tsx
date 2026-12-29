import "./small-switch.css";

/**
 * The hero's switch, small and flat, for app pages: home (30) and the mock result (26). A picture, not a control:
 * the sentence beside it says the same in words.
 */
export const SmallSwitch = ({ isReady }: { isReady: boolean }) => (
  <svg viewBox="0 0 200 68" width="200" height="68" aria-hidden="true" className="small-switch" data-ready={isReady || undefined}>
    <rect className="small-switch-plate" x="0.5" y="0.5" width="199" height="67" rx="22" />
    <text x="46" y="27" textAnchor="middle">
      NOT YET
    </text>
    <text x="156" y="27" textAnchor="middle">
      READY
    </text>
    <circle className="small-switch-not-yet" cx="46" cy="46" r="6.5" />
    <circle className="small-switch-ready" cx="156" cy="46" r="6.5" />
    <rect className="small-switch-slot" x="81" y="38" width="40" height="16" rx="8" />
    <path className="small-switch-lever" d={isReady ? "M101 46 113 16" : "M101 46 89 16"} />
    <circle className="small-switch-pivot" cx="101" cy="46" r="4" />
  </svg>
);
