import "./gap-report.css";
import Link from "next/link";
import { CheckIcon } from "@/components/question/icons";
import { READY } from "@/config/ready";
import type { ReportView } from "./logic";
import { PrintButton } from "./PrintButton";

/** The rows turn into a grid on phones, which makes browsers forget that they are a table: hence the roles. */
const Head = ({ columns }: { columns: string[] }) => (
  <thead className="sr-only" role="rowgroup">
    <tr role="row">
      {columns.map((name) => (
        <th key={name} role="columnheader" scope="col">
          {name}
        </th>
      ))}
    </tr>
  </thead>
);

/** One page to print or keep. It never holds a question. */
export const GapReport = ({ view, resultHref }: { view: ReportView; resultHref: string }) => (
  <main className="gap-report">
    <div className="gap-report-in">
      <div className="gap-report-top">
        <Link href={resultHref} className="gap-report-back">
          <span aria-hidden="true">← </span>Back to result
        </Link>
        <PrintButton />
      </div>
      <article className="gap-report-sheet">
        <p className="gap-report-label">{view.label}</p>
        <h1 className="gap-report-title">{view.title}</h1>
        <p className="gap-report-score">{view.score}</p>

        <section aria-labelledby="gap-report-sections">
          <h2 id="gap-report-sections">Sections</h2>
          <table role="table" aria-labelledby="gap-report-sections" className="gap-report-table">
            <Head columns={["Section", "Right", "Percent", "Lost"]} />
            <tbody role="rowgroup">
              {view.sections.map(({ name, score, pct, isUnder, lost }) => (
                <tr key={name} role="row" className="gap-report-section">
                  <th role="rowheader" scope="row">
                    {name}
                  </th>
                  <td role="cell">{score}</td>
                  <td role="cell" className="gap-report-pct">
                    {isUnder && <span>Under {READY.sectionMinPct}% </span>}
                    {pct}%
                  </td>
                  <td role="cell">{lost}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {view.next.length > 0 && (
          <section aria-labelledby="gap-report-next">
            <h2 id="gap-report-next">What to do next</h2>
            <ol className="gap-report-steps">
              {view.next.map(({ title, section, guide, href, practice }, i) => (
                <li key={title}>
                  <span className="gap-report-number" aria-hidden="true">
                    {i + 1}
                  </span>
                  <span className="gap-report-topic">
                    <strong>{title}</strong>
                    {section && <span>{section}</span>}
                  </span>
                  <span className="gap-report-guide">
                    <Link href={href}>
                      Read the guide<span className="sr-only">: {title}</span>
                    </Link>
                    <span className="gap-report-on-paper">Guide: {guide}</span>
                  </span>
                  <span className="gap-report-practice">{practice}</span>
                </li>
              ))}
            </ol>
          </section>
        )}

        <section aria-labelledby="gap-report-rules">
          <h2 id="gap-report-rules">The four rules</h2>
          <table role="table" aria-labelledby="gap-report-rules" className="gap-report-table">
            <Head columns={["Rule", "Where you are", "Status"]} />
            <tbody role="rowgroup">
              {view.rules.map(({ key, name, proof, status }) => (
                <tr key={key} role="row" className="gap-report-rule">
                  <th role="rowheader" scope="row">
                    {name}
                  </th>
                  <td role="cell">{proof}</td>
                  <td role="cell" className="gap-report-status">
                    {status === "met" && (
                      <span className="gap-report-met">
                        <CheckIcon />
                        <span>Met</span>
                      </span>
                    )}
                    {status === "notYet" && <span className="gap-report-not-yet">Not yet</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <footer className="gap-report-foot">
          <span>{view.website}</span>
          <span>{view.printedOn}</span>
          <span>Not affiliated with Salesforce.</span>
        </footer>
      </article>
    </div>
  </main>
);
