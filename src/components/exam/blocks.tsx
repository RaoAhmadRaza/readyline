import { isExamOpen } from "@/data/exams/open";
import type { ExamPageData } from "@/data/exams/types";
import { nextStep } from "./deviceState";
import { GrowOnView } from "./GrowOnView";

type Block = { exam: ExamPageData };

const NewTab = () => <span className="sr-only"> (opens in a new tab)</span>;

const stepsFor = ({ slug }: ExamPageData) => [
  { title: "10 questions", body: "One or more from every exam section, weighted like the real exam." },
  { title: "Points at risk", body: "Your sections ranked by how many exam marks each is costing you." },
  { title: "A dated plan", body: isExamOpen(slug) ? "Tell us your exam date and free evenings. Get a day-by-day plan." : "Coming soon for this exam." },
];

/** Block 4. */
export const CheckSteps = ({ exam }: Block) => (
  <section id="check" className="exam-block" aria-labelledby="check-title">
    <h2 id="check-title" className="exam-h2">
      What the 10-question check gives you
    </h2>
    <ol className="exam-steps">
      {stepsFor(exam).map(({ title, body }, i) => (
        <li key={title} className="exam-card exam-step">
          <span aria-hidden="true" className="exam-lcd">
            <span className="exam-lcd-ghost">8</span>
            <span className="exam-lcd-ink">{i + 1}</span>
          </span>
          <h3 className="exam-h3">{title}</h3>
          <p className="exam-body">{body}</p>
        </li>
      ))}
    </ol>
    <div className="exam-cta-row">
      <a href={nextStep(exam.slug, "none").href} className="exam-btn exam-btn-lg">
        Start the 10-question check
      </a>
      <p className="exam-note">Takes most people a few minutes. You can stop and come back on this device.</p>
    </div>
  </section>
);

/** Block 5. A row whose value is not confirmed is left out, never guessed. */
export const Facts = ({ exam }: Block) => (
  <section id="facts" className="exam-block" aria-labelledby="facts-title">
    <h2 id="facts-title" className="exam-h2">
      Exam facts
      {exam.status === "retired" && <span className="exam-tag">historic</span>}
    </h2>
    <div className="exam-card exam-table-card">
      <table className="exam-facts">
        <tbody>
          {exam.facts
            .filter((row): row is { label: string; value: string } => row.value !== null)
            .map(({ label, value }) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                <td>{value}</td>
              </tr>
            ))}
        </tbody>
      </table>
    </div>
    <p className="exam-source">
      <a href={exam.factsSource.url} target="_blank" rel="noopener" className="exam-link">
        Source: official exam guide ↗
        <NewTab />
      </a>{" "}
      · checked {exam.factsSource.checkedAt}
    </p>
  </section>
);

/** Block 6. A real table; the bars are decoration, the numbers are in the cells. */
export const Weights = ({ exam }: Block) => (
  <section id="sections" className="exam-block" aria-labelledby="sections-title">
    <h2 id="sections-title" className="exam-h2">
      What the exam covers
    </h2>
    <div className="exam-card exam-table-card">
      <GrowOnView>
        <table className="exam-weights">
          {/* sr-only on the cells: hiding the thead itself drops the headers in Safari VoiceOver. */}
          <thead>
            <tr>
              <th scope="col" className="sr-only">Section</th>
              <th scope="col" className="sr-only">Share of the exam</th>
              <th scope="col" className="sr-only">Questions</th>
            </tr>
          </thead>
          <tbody>
            {exam.sections.map(({ name, weight, approx, guideHref }, i) => (
              <tr key={name}>
                <th scope="row">
                  <a href={guideHref} className="exam-link exam-weight-name">
                    {name}
                  </a>
                  <span className="exam-weight-approx exam-weight-approx-sm">≈ {approx} of 60 questions</span>
                </th>
                <td>
                  <span className="exam-weight-cell">
                    <span aria-hidden="true" className="exam-weight-track">
                      <span className="exam-weight-fill" style={{ width: `${weight}%`, transitionDelay: `${i * 40}ms` }} />
                    </span>
                    <span className="exam-weight-pct">{weight}%</span>
                  </span>
                </td>
                <td className="exam-weight-approx exam-weight-approx-lg">≈ {approx} of 60 questions</td>
              </tr>
            ))}
          </tbody>
        </table>
      </GrowOnView>
      {exam.sectionsNote && <p className="exam-callout">{exam.sectionsNote}</p>}
    </div>
  </section>
);

/** Block 7. */
export const Ready = ({ exam }: Block) => (
  <section id="ready" className="exam-block" aria-labelledby="ready-title">
    <h2 id="ready-title" className="exam-h2">
      When we say ready
    </h2>
    <ol className="exam-card exam-rules">
      {[
        `Two mocks in a row at ${exam.readyScore} of 60 or more`,
        "Both made of questions you have never seen",
        "No section under 60% across both",
        "The latest mock less than 14 days old",
      ].map((rule) => (
        <li key={rule}>{rule}</li>
      ))}
    </ol>
    <p className="exam-after">
      We never say ‘you will pass’. We say ready, or not yet and why.{" "}
      <a href="/method#ready" className="exam-link exam-strong-link">
        How we decide →
      </a>
    </p>
  </section>
);

/** Block 8. */
export const Guide = ({ exam }: Block) => (
  <section id="guide" className="exam-block" aria-labelledby="guide-title">
    <h2 id="guide-title" className="exam-h2">
      Free study guide
    </h2>
    <p className="exam-lede">
      One page per exam section, written from the official documentation. Every practice miss links to the right topic.
    </p>
    <ul className="exam-guide-chips">
      {exam.sections.map(({ name, guideHref }) => (
        <li key={name}>
          <a href={guideHref} className="exam-guide-chip">
            {name}
          </a>
        </li>
      ))}
    </ul>
    <a href={exam.guideHref} className="exam-btn exam-btn-outline">
      Open the study guide
    </a>
  </section>
);

/** Block 9. */
export const Method = ({ exam }: Block) => (
  <section id="method" className="exam-block" aria-labelledby="method-title">
    <h2 id="method-title" className="exam-h2">
      How we make questions
    </h2>
    <ul className="exam-card exam-method">
      {[
        { ok: true, text: `Written by ${exam.writtenBy ?? "[author to confirm]"}` },
        { ok: true, text: "Checked by a second expert" },
        { ok: true, text: "Linked to official documentation" },
        { ok: false, text: "Never questions remembered from a real exam" },
      ].map(({ ok, text }) => (
        <li key={text}>
          <span aria-hidden="true" data-ok={ok} className="exam-mark">
            {ok ? "✓" : "✗"}
          </span>
          {text}
        </li>
      ))}
    </ul>
    <p className="exam-after">
      <a href="/method" className="exam-link exam-strong-link">
        Read the method →
      </a>
      <a href="/corrections" className="exam-link exam-strong-link">
        See corrections →
      </a>
    </p>
  </section>
);

/** Block 12. */
export const About = ({ exam }: Block) => (
  <section id="about" className="exam-block exam-about" aria-label="About this page">
    <p>Independent. Not affiliated with Salesforce.</p>
    {exam.formerNames.length > 0 && <p>Formerly known as: {exam.formerNames.join(", ")}</p>}
  </section>
);

/** Shown above everything when the exam is retired. */
export const Retired = ({ exam }: Block) =>
  exam.status === "retired" && exam.replacedBy ? (
    <p role="note" className="exam-retired">
      This exam was replaced by{" "}
      <a href={exam.replacedBy.href} className="exam-link">
        {exam.replacedBy.name}
      </a>
      .
    </p>
  ) : null;
