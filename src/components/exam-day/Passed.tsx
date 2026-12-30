import type { ReactNode } from "react";
import { MATCHES } from "./logic";
import type { Outcome } from "./types";

type PassedProps = {
  said: ReactNode;
  outcome: Outcome;
  change: (part: "match" | "mayCount", next: Partial<Outcome>) => void;
  line: (part: "match" | "mayCount") => ReactNode;
};

export const Passed = ({ said, outcome, change, line }: PassedProps) => (
  <>
    <section className="exam-day-card exam-day-roomy" aria-labelledby="exam-day-title">
      {said}
      <h1 id="exam-day-title" tabIndex={-1} data-exam-day-title="" className="exam-day-title exam-day-title-answer">
        <span>Well done.</span> <span>You earned it.</span>
      </h1>
    </section>
    <section className="exam-day-card exam-day-roomy" aria-label="Optional questions">
      <p className="exam-day-soft">Optional</p>
      <fieldset>
        <legend className="exam-day-heading">Did our result match the real one?</legend>
        <div className="exam-day-matches">
          {MATCHES.map(({ key, label }) => (
            <label key={key} className="exam-day-match">
              <input type="radio" name="match" checked={outcome.match === key} onChange={() => change("match", { match: key })} />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      {line("match")}
      <label className="exam-day-consent">
        <input type="checkbox" checked={outcome.mayCount} onChange={(event) => change("mayCount", { mayCount: event.target.checked })} />
        May we count your answer in our public results? No name is shown.
      </label>
      {line("mayCount")}
    </section>
  </>
);
