import { authors } from "@/config/authors";
import { reportedOutcomes, RESULTS_MIN } from "@/config/results";
import { RULES } from "@/mocks/check/questionLint";
import { method, riskRows } from "./load";
import { resultsFigure } from "./logic";
import { TickIcon } from "./icons";
import { DocSections, TrustPageLayout } from "./TrustPageLayout";

const STEPS = ["Draft", "Expert check", "Second check", "Published", "Recheck due", "Retired"];

function Who() {
  if (authors.length === 0) {
    return (
      <div className="tp-placeholder">
        <p>Our authors and checkers will be listed here by name, with their credentials and what each of them checks.</p>
        <p className="tp-tag">Coming before launch</p>
      </div>
    );
  }
  return (
    <ul className="tp-authors">
      {authors.map(({ name, credentials, checks }) => (
        <li key={name} className="tp-card">
          <p className="tp-author-name">{name}</p>
          <p>{credentials}</p>
          <p>Checks: {checks}</p>
        </li>
      ))}
    </ul>
  );
}

function Steps() {
  return (
    <div className="tp-steps-wrap">
      <span className="tp-steps-line" aria-hidden="true" />
      <ol className="tp-steps">
        {STEPS.map((step) => (
          <li key={step} className="tp-step" data-published={step === "Published" ? "" : undefined}>
            {step}
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Generated from the linter's own rules, so the page can only name checks that run. */
function Checks() {
  return (
    <ul className="tp-checks">
      {RULES.map(({ id, label }) => (
        <li key={id}>
          <TickIcon className="tp-tick" />
          <span className="sr-only">Checked: </span>
          {label}
        </li>
      ))}
    </ul>
  );
}

function RiskTable() {
  return (
    <div className="tp-card tp-table-card">
      <table className="tp-table">
        <caption className="sr-only">Worked example, B2C Commerce Developer: marks at risk in two sections</caption>
        <thead>
          <tr>
            <th scope="col">Section</th>
            <th scope="col">Exam questions</th>
            <th scope="col">Missed</th>
            <th scope="col">Marks at risk</th>
          </tr>
        </thead>
        <tbody>
          {riskRows.map(({ section, examQuestions, missedPct, atRisk }) => (
            <tr key={section}>
              <th scope="row">{section}</th>
              <td>{examQuestions}</td>
              <td>{missedPct}%</td>
              <td>
                <span aria-hidden="true">≈ </span>
                <span className="sr-only">about </span>
                {atRisk}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Formula() {
  return <p className="tp-strip">marks at risk = exam questions in the section × share of check answers missed</p>;
}

function Results() {
  const figure = resultsFigure(reportedOutcomes, RESULTS_MIN);
  if (!figure) return <p className="tp-results">Not enough answers yet.</p>;
  return (
    <p className="tp-results">
      {figure.passedPct}% of &ldquo;ready&rdquo; learners who told us their result passed ({figure.answers} answers).
    </p>
  );
}

export function MethodPage() {
  return (
    <TrustPageLayout {...method} topics={method.sections}>
      <DocSections
        sections={method.sections}
        blocks={{ who: <Who />, steps: <Steps />, checks: <Checks />, "risk-table": <RiskTable />, formula: <Formula />, results: <Results /> }}
      />
    </TrustPageLayout>
  );
}
