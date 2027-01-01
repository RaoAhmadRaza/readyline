import type { CSSProperties, ReactNode } from "react";
import { READY } from "@/config/ready";
import { sectionStrength, type SectionStrength } from "@/lib/strength";
import { GoLink } from "./GoLink";
import { ArrowIcon } from "./icons";
import { aboutMarks, practiceHref, sourceLine, type HomeExam, type HomeFacts } from "./logic";

const LINE = { "--line": `${READY.sectionMinPct}%` } as CSSProperties;

const Bar = ({ pct }: { pct: number }) => (
  <span className="hs-bar" aria-hidden="true">
    <span className="hs-bar-track">
      <span className="hs-bar-fill" style={{ width: `${pct}%` }} />
    </span>
  </span>
);

function WeakRow({ row, exam }: { row: SectionStrength; exam: HomeExam }) {
  const { section, pct, marks, isUnder, isEarly } = row;
  const href = practiceHref(exam, section);
  const inside = (
    <>
      <span className="hs-weak-name">{section}</span>
      <span className="sr-only">, </span>
      <Bar pct={pct} />
      <span className="hs-weak-pct">{pct}%</span>
      <span className="sr-only">, </span>
      {(isUnder || isEarly) && (
        <span className="hs-tags">
          {isUnder && (
            <>
              <span className="hs-tag">Under {READY.sectionMinPct}%</span>
              <span className="sr-only">, </span>
            </>
          )}
          {isEarly && (
            <>
              <span className="hs-early">Early estimate</span>
              <span className="sr-only">, </span>
            </>
          )}
        </span>
      )}
      <span className="hs-weak-marks">{aboutMarks(marks)}</span>
    </>
  );
  if (!isUnder) {
    return (
      <li>
        <GoLink href={href} className="hs-weak hs-weak-open">
          {inside}
          <ArrowIcon />
        </GoLink>
      </li>
    );
  }
  // A long name would push the bar away, so only screen readers get it.
  const isShort = !section.includes(" ");
  return (
    <li className="hs-weak hs-weak-under">
      {inside}
      <GoLink href={href} className="hs-link hs-weak-link">
        Practise <span className={isShort ? undefined : "sr-only"}>{section}</span>
      </GoLink>
    </li>
  );
}

const CheckRow = ({ section, marks, exam }: { section: string; marks: number; exam: HomeExam }) => (
  <li>
    <GoLink href={practiceHref(exam, section)} className="hs-weak hs-weak-open hs-weak-check">
      <span className="hs-weak-name">{section}</span>
      <span className="sr-only">, </span>
      <span className="hs-weak-marks">{aboutMarks(marks)}</span>
      <ArrowIcon />
    </GoLink>
  </li>
);

function Card({ line, children }: { line: string; children?: ReactNode }) {
  return (
    <section className="hs-card" aria-labelledby="hs-weak">
      <h2 id="hs-weak" className="hs-heading">
        What is still weak
      </h2>
      <p className="hs-line">{line}</p>
      {children && (
        <ul className="hs-weak-list" style={LINE}>
          {children}
        </ul>
      )}
    </section>
  );
}

export function WeakCard({ facts }: { facts: Pick<HomeFacts, "mocks" | "practice" | "check" | "exam"> }) {
  const { mocks, practice, check, exam } = facts;
  const { from, rows } = sectionStrength(mocks, exam.sections, practice);
  // Two questions a section are too few for a fair percentage, so the check gives marks only, where nothing better is known.
  const fromCheck = (check ?? [])
    .map(({ section, atRisk }) => ({ section, marks: Math.round(atRisk) }))
    .filter(({ section, marks }) => marks > 0 && !rows.some((row) => row.section === section));
  const checkRows = fromCheck.map(({ section, marks }) => <CheckRow key={section} section={section} marks={marks} exam={exam} />);
  if (rows.length > 0) {
    const line = `${sourceLine(from, Object.keys(practice).length > 0)} The line marks ${READY.sectionMinPct}%.`;
    return (
      <Card line={checkRows.length > 0 ? `${line} Sections without a bar are from your check.` : line}>
        {rows.map((row) => (
          <WeakRow key={row.section} row={row} exam={exam} />
        ))}
        {checkRows}
      </Card>
    );
  }
  if (!check) return <Card line="Your first practice set starts this." />;
  if (checkRows.length === 0) return <Card line="No section lost marks on your check. Practice shows more." />;
  return <Card line="From your check. An early estimate.">{checkRows}</Card>;
}
