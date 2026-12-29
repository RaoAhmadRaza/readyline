/** Still scoring: the page's outline in its usual sizes, so nothing jumps when the result arrives. */
export const Counting = ({ label }: { label: string }) => (
  <div className="mock-result-in">
    <section className="mock-result-answer">
      <p className="mock-result-label">{label}</p>
      <div className="mock-result-switch mock-result-shape" />
      <div className="mock-result-says" role="status">
        <h1 className="mock-result-title">
          <span>Counting your answers…</span>
        </h1>
      </div>
      <span className="mock-result-lcd" aria-hidden="true" />
      <div className="mock-result-where" aria-hidden="true">
        <div className="mock-result-line">
          <span className="mock-result-track" />
        </div>
        <p className="mock-result-words mock-result-shape" />
      </div>
      <div className="mock-result-next" aria-hidden="true">
        <div className="mock-result-actions">
          <span className="mock-result-button mock-result-shape" />
        </div>
      </div>
    </section>
    <div className="mock-result-card mock-result-hold-rules" aria-hidden="true" />
    <div className="mock-result-card mock-result-hold-sections" aria-hidden="true" />
  </div>
);
