const ROWS = ["66%", "54%", "60%", "57%"];

export const QuestionCard = () => (
  <div className="card card-question bg-cloud">
    {ROWS.map((width, i) => (
      <div key={i} className="question-row">
        <span className="question-radio" />
        <span className="h-3 rounded-full bg-slate/45" style={{ width }} />
      </div>
    ))}
    <div data-highlight className="question-highlight">
      <span className="question-radio question-radio-on" />
      <span data-correct className="ml-auto flex items-center gap-3 pr-4">
        Correct
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none">
          <path data-check d="m4 13 5 5L20 6" stroke="currentColor" strokeWidth="3.4" />
        </svg>
      </span>
    </div>
  </div>
);
