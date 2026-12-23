import Link from "next/link";
import type { ReactNode } from "react";
import { formatDay, type ProseSection } from "@/components/trustpages/logic";
import { Inline, Prose } from "@/components/trustpages/Prose";
import { TrustH2 } from "@/components/trustpages/TrustShell";

const CheckMark = () => (
  <span className="lg-tick" aria-hidden="true">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="m6 12.5 4 4 8-9" />
    </svg>
  </span>
);

/** "In plain words": the page's promises, from the "- " lines of the summary section. */
function PlainWords({ id, title, body }: ProseSection) {
  const lines = body.split("\n").filter((line) => line.startsWith("- ")).map((line) => line.slice(2));
  return (
    <section className="lg-plain" aria-labelledby={id}>
      <h2 id={id} className="lg-plain-label" data-toc="" tabIndex={-1}>
        {title}
      </h2>
      <ul className="lg-plain-list">
        {lines.map((line) => (
          <li key={line}>
            <CheckMark />
            <span>
              <Inline text={line} />
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The summary box, then each section: H2 with copy-link, then the text with the page's blocks. */
export function LegalSections({ sections, blocks }: { sections: ProseSection[]; blocks: Record<string, ReactNode> }) {
  return sections.map((section) =>
    section.id === "summary" ? (
      <PlainWords key={section.id} {...section} />
    ) : (
      <section key={section.id} className="tp-section" aria-labelledby={section.id}>
        <TrustH2 id={section.id}>{section.title}</TrustH2>
        <div className="tp-prose">
          <Prose text={section.body} blocks={blocks} />
        </div>
      </section>
    ),
  );
}

export type Cell = { main: ReactNode; sub?: string };

/** A real table on wide screens; under 64rem each row becomes a card, the column names as labels. */
export function LegalTable({ caption, columns, rows }: { caption: string; columns: readonly string[]; rows: { key: string; cells: Cell[]; extra?: ReactNode }[] }) {
  return (
    <div className="tp-card lg-table-card">
      {/* Explicit roles: the stacked cards use display:block, which drops table semantics in Safari. */}
      <table className="lg-table" role="table">
        <caption className="sr-only">{caption}</caption>
        <thead role="rowgroup">
          <tr role="row">
            {columns.map((column) => (
              <th key={column} scope="col" role="columnheader">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {rows.map(({ key, cells, extra }) => [
            <tr key={key} role="row" data-has-extra={extra ? "" : undefined}>
              {cells.map(({ main, sub }, i) => {
                const content = (
                  <>
                    <span className="lg-cell-main">{main}</span>
                    {sub && <span className="lg-cell-sub">{sub}</span>}
                  </>
                );
                return i === 0 ? (
                  <th key={i} scope="row" role="rowheader" data-label={columns[i]}>
                    {content}
                  </th>
                ) : (
                  <td key={i} role="cell" data-label={columns[i]}>
                    {content}
                  </td>
                );
              })}
            </tr>,
            extra && (
              <tr key={`${key}-extra`} role="row" className="lg-extra-row">
                <td role="cell" colSpan={columns.length}>
                  {extra}
                </td>
              </tr>
            ),
          ])}
        </tbody>
      </table>
    </div>
  );
}

/** The dated log: newest first. */
export function ChangesLog({ changes }: { changes: { date: string; summary: string }[] }) {
  return (
    <ul className="lg-changes">
      {changes.map(({ date, summary }) => (
        <li key={`${date}-${summary}`}>
          <time dateTime={date}>{formatDay(date)}</time>
          <span>{summary}</span>
        </li>
      ))}
    </ul>
  );
}

/** Pre-launch only: above the top band. */
export function DraftBanner({ count }: { count: number }) {
  return (
    <div className="lg-draft" role="note">
      <p>
        Draft. Lawyer review before launch. {count} {count === 1 ? "value" : "values"} to confirm.{" "}
        <Link href="/dev/legal-todo">See the list</Link>
      </p>
    </div>
  );
}
