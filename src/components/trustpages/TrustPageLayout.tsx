import "./trust-pages.css";
import type { ReactNode } from "react";
import { CloudShape } from "@/components/hero/Clouds";
import { SITE } from "@/config/site";
import { formatDay, type ProseSection } from "./logic";
import { Prose } from "./Prose";
import { ContentsSheet, TrustH2, TrustShell } from "./TrustShell";

/** Three faint, still clouds in the top band: the page's only decoration. */
const CLOUDS = [
  { left: "-2%", top: "28px", width: "9%" },
  { left: "70%", top: "18px", width: "8%", flip: true },
  { left: "90%", top: "92px", width: "10%", flip: true },
];

type Props = {
  eyebrow: string;
  title: string;
  summary: string;
  /** YYYY-MM-DD, computed by the page: a content file's date or the newest entry's. */
  updated: string;
  /** Top right on desktop, under the summary on phones (Updates: "Follow by RSS"). */
  action?: ReactNode;
  /** Dev-only notes above the body. */
  banner?: ReactNode;
  topics: { id: string; title: string }[];
  children: ReactNode;
};

/** One template for /method, /corrections, /updates and /refunds. */
export function TrustPageLayout({ eyebrow, title, summary, updated, action, banner, topics, children }: Props) {
  return (
    <main className="tp-page">
      <header className="tp-band">
        <div className="tp-clouds" aria-hidden="true">
          {CLOUDS.map((cloud) => (
            <CloudShape key={cloud.left} {...cloud} />
          ))}
        </div>
        <div className="tp-band-inner">
          <div className="tp-head">
            <p className="tp-eyebrow">{eyebrow}</p>
            <h1 className="tp-h1">{title}</h1>
            <p className="tp-summary">{summary}</p>
            <p className="tp-updated">
              Last updated <time dateTime={updated}>{formatDay(updated)}</time>
            </p>
          </div>
          {action && <div className="tp-action">{action}</div>}
        </div>
      </header>

      <TrustShell topics={topics}>
        {banner}
        <div className="tp-sheet-slot">
          <ContentsSheet />
        </div>
        {children}
        <footer className="tp-end">
          <p className="tp-wrong">
            Something wrong on this page? Email{" "}
            <a href={`mailto:${SITE.supportEmail}`} aria-label={`Email ${SITE.supportEmail}`}>
              {SITE.supportEmail}
            </a>
            .
          </p>
          <p className="tp-independent">Independent. Not affiliated with Salesforce.</p>
        </footer>
      </TrustShell>
    </main>
  );
}

/** The sections of a content file (method, refunds): H2 with copy-link, then the text. 56 px apart, hairline between. */
export function DocSections({ sections, blocks }: { sections: ProseSection[]; blocks?: Record<string, ReactNode> }) {
  return sections.map(({ id, title, body }) => (
    <section key={id} className="tp-section" aria-labelledby={id}>
      <TrustH2 id={id}>{title}</TrustH2>
      <div className="tp-prose">
        <Prose text={body} blocks={blocks} />
      </div>
    </section>
  ));
}
