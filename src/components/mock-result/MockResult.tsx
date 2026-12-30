import Link from "next/link";
import { SmallSwitch } from "@/components/ready-switch/SmallSwitch";
import type { Action, ResultView } from "./logic";
import { RuleList } from "./RuleList";
import { Score, ScoreLine } from "./ScoreLine";
import { SectionBars } from "./SectionBars";

const Buttons = ({ lead, actions }: { lead: string | null; actions: Action[] }) => (
  <div className="mock-result-next">
    {lead && <p className="mock-result-lead">{lead}</p>}
    <div className="mock-result-actions">
      {actions.map(({ label, href }, i) => (
        <Link key={label} href={href} prefetch={false} className={`mock-result-button ${i > 0 ? "mock-result-button-line" : ""}`}>
          {label}
        </Link>
      ))}
    </div>
  </div>
);

function Answer({ view }: { view: ResultView }) {
  const { label, isReady, title, notes, score, lead, actions } = view;
  return (
    <section className="mock-result-answer">
      <p className="mock-result-label">{label}</p>
      <div className="mock-result-switch">
        <SmallSwitch isReady={isReady} />
      </div>
      <div className="mock-result-says">
        <h1 tabIndex={-1} className="mock-result-title">
          <span>{title[0]}</span> <span>{title[1]}</span>
        </h1>
        {notes.map((note) => (
          <p key={note} className="mock-result-note">
            {note}
          </p>
        ))}
      </div>
      <Score {...score} />
      <div className="mock-result-where">
        <p className="sr-only">
          Score: {score.right} of {score.total}. Pass mark {score.pass}. Ready line {score.ready}.
        </p>
        <ScoreLine {...score} />
        <p className="mock-result-words">{score.words}</p>
      </div>
      <Buttons lead={lead} actions={actions} />
    </section>
  );
}

/** The finished result. Everything is in the first paint; Intro only adds motion on top. */
export const MockResult = ({ view }: { view: ResultView }) => (
  <>
    <Answer view={view} />
    <RuleList rules={view.rules} />
    <SectionBars sections={view.sections} note={view.sectionsNote} />
    <nav aria-label="Look back" className="mock-result-back">
      {view.lookBack.map(({ label, href }) => (
        <Link key={label} href={href} prefetch={false} className="mock-result-button mock-result-button-line">
          {label}
        </Link>
      ))}
    </nav>
    <footer className="mock-result-small">
      <p>This is our practice result, not a Salesforce score or a promise that you will pass.</p>
      <p>Independent. Not affiliated with Salesforce.</p>
    </footer>
  </>
);
