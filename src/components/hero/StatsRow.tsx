const STATS = [
  { value: ["400"], count: 400, label: "original questions" },
  { value: ["4"], count: 4, label: "public ready rules" },
  { value: ["1", "·3", "·7"], label: "day reviews" },
  { value: ["12"], count: 12, label: "months, one payment" },
];

export const StatsRow = () => (
  <div data-stats-fade className="w-full">
    <dl data-group="stats" className="stats">
      {STATS.map(({ value, count, label }, i) => (
          <div key={label} className="stat">
            {i > 0 && <span aria-hidden="true" data-divider className="stat-divider" />}
            <dt className="stat-label">{label}</dt>
            <dd data-intro data-stat={count ?? "pop"} className="stat-value">
              {value.map((part) => (
                <span key={part} className="inline-block">
                  {part}
                </span>
              ))}
            </dd>
          </div>
      ))}
    </dl>
  </div>
);
