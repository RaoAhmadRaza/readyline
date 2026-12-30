import type { CSSProperties } from "react";
import { READY } from "@/config/ready";
import type { SectionView } from "./logic";

const LINE = { "--line": `${READY.sectionMinPct}%`, "--line-share": READY.sectionMinPct / 100 } as CSSProperties;

const Row = ({ name, share, pct, isUnder, detail, i }: SectionView & { i: number }) => (
  <li className="mock-result-section" data-under={isUnder || undefined} style={{ "--at": `${pct}%`, "--i": i } as CSSProperties}>
    <span className="mock-result-section-name">{name}</span>
    <span className="sr-only">, </span>
    <span className="mock-result-pct">
      {isUnder && <span className="mock-result-under">Under {READY.sectionMinPct}%</span>} <b>{pct}%</b>
    </span>
    <span className="sr-only">, </span>
    <span className="mock-result-bar" aria-hidden="true">
      <span className="mock-result-fill" />
    </span>
    <span className="mock-result-detail">{detail}</span>
    <span className="sr-only">, </span>
    <span className="mock-result-share">{share}</span>
  </li>
);

export const SectionBars = ({ sections, note }: { sections: SectionView[]; note: string | null }) => (
  <section className="mock-result-card" aria-labelledby="mock-result-sections">
    <h2 id="mock-result-sections" className="mock-result-heading">
      Sections in this mock
    </h2>
    {note && <p className="mock-result-section-note">{note}</p>}
    <ul className="mock-result-sections" style={LINE}>
      {sections.map((section, i) => (
        <Row key={section.name} {...section} i={i} />
      ))}
    </ul>
  </section>
);
