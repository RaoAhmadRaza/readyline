import type { Change } from "@/data/trust";

type Props = { change: Change; index: number; isOpen: boolean; onToggle: () => void };

const Diff = ({ before, after, affected }: Change) => (
  <>
    <p className="trust-diff">
      <span aria-hidden="true" className="trust-mark" data-mark="before">
        −
      </span>
      <span>
        <span className="sr-only">Before: </span>
        <del>{before}</del>
      </span>
    </p>
    <p className="trust-diff">
      <span aria-hidden="true" className="trust-mark" data-mark="after">
        +
      </span>
      <span>
        <span className="sr-only">After: </span>
        <ins>{after}</ins>
      </span>
    </p>
    <p className="trust-affected">
      {affected}
      <a href="#explained" className="trust-question-link">
        See question 1 <span aria-hidden="true">↑</span>
      </a>
    </p>
  </>
);

export function ChangelogEntry({ change, index, isOpen, onToggle }: Props) {
  const ids = { head: `trust-entry-${index}`, body: `trust-entry-body-${index}` };

  return (
    <li data-entry data-open={isOpen || undefined} className="trust-entry">
      <button type="button" id={ids.head} aria-expanded={isOpen} aria-controls={ids.body} className="trust-entry-head" onClick={onToggle}>
        <span data-date className="trust-date">
          {change.date}
        </span>
        <span className="trust-entry-text">
          {change.id} {change.text}
        </span>
        <svg aria-hidden="true" viewBox="0 0 20 20" className="trust-chevron">
          <path d="m7 3 7 7-7 7" />
        </svg>
      </button>
      <div id={ids.body} role="region" aria-labelledby={ids.head} inert={!isOpen} className="trust-entry-body">
        <div>{change.after ? <Diff {...change} /> : <p>{change.detail}</p>}</div>
      </div>
    </li>
  );
}
