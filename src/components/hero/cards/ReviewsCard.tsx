const Checkbox = () => (
  <svg viewBox="0 0 26 26" width="26" height="26" fill="none" className="shrink-0 text-navy">
    <rect x="1.5" y="1.5" width="23" height="23" rx="6" stroke="currentColor" strokeWidth="3" />
    <path data-tick d="m7 13.5 4 4 8-9" stroke="currentColor" strokeWidth="3.2" pathLength="1" />
  </svg>
);

/** The count rolls by sliding a 0–9 strip; CSS handles the motion. */
export const ReviewsCard = ({ count }: { count: number }) => (
  <div className="card card-reviews bg-cyan">
    <div className="flex items-center gap-4">
      <Checkbox />
      <span className="h-3 w-[66%] rounded-full bg-slate/55" />
    </div>
    <div className="mt-2.5 flex items-center gap-4">
      <Checkbox />
      <span className="h-3 w-[54%] rounded-full bg-slate/55" />
    </div>
    <div className="reviews-chip">
      <span className="roll">
        <span className="roll-strip" style={{ transform: `translateY(${-count * 10}%)` }}>
          {Array.from({ length: 10 }, (_, n) => (
            <span key={n}>{n}</span>
          ))}
        </span>
      </span>
      reviews due today
    </div>
  </div>
);
