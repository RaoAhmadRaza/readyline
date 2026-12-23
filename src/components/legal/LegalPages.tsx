import "./legal.css";
import { Fragment, type ReactNode } from "react";
import { EVENTS } from "@/config/events";
import { LEGAL } from "@/config/legal";
import { PROCESSORS } from "@/config/processors";
import { STORAGE } from "@/config/storage";
import { Prose } from "@/components/trustpages/Prose";
import { TrustPageLayout } from "@/components/trustpages/TrustPageLayout";
import { SITE_URL } from "@/data/examCards";
import { IS_LAUNCH, openValues, privacy, problems, terms, type LegalDoc } from "./load";
import { ChangesLog, DraftBanner, LegalSections, LegalTable } from "./parts";
import { Tbc } from "./Tbc";
import { COLLECT, PAGE_TEXT } from "./values";

const IS_DRAFT = !IS_LAUNCH && problems.length > 0;

/** Safe inside a <script> tag: "<" can never close it. */
const toScriptJson = (value: unknown) => JSON.stringify(value).replace(/</g, "\\u003c");

/** Draft banner, the trust-page template, and WebPage data dated from the changes log. */
function LegalShell({ doc, path, blocks }: { doc: LegalDoc; path: string; blocks: Record<string, ReactNode> }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: `${doc.eyebrow} | Readyline`,
    description: doc.summary,
    url: `${SITE_URL}${path}`,
    dateModified: doc.updated,
  };
  return (
    <>
      {IS_DRAFT && <DraftBanner count={openValues.length} />}
      <TrustPageLayout {...doc} topics={doc.sections.map(({ id, title }) => ({ id, title }))}>
        <LegalSections sections={doc.sections} blocks={blocks} />
      </TrustPageLayout>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toScriptJson(jsonLd) }} />
    </>
  );
}

const company = {
  "legal-name": <Tbc value={LEGAL.company.legalName} name="Company legal name" />,
  address: <Tbc value={LEGAL.company.address} name="Registered address" />,
};

// ---------------------------------------------------------------- /privacy

function EventsList() {
  return (
    <details className="lg-details">
      <summary>
        <span className="lg-when-closed">{PAGE_TEXT.events.open}</span>
        <span className="lg-when-open">{PAGE_TEXT.events.close}</span>
      </summary>
      <ul className="lg-events">
        {EVENTS.map(({ name, description, fields }) => (
          <li key={name}>
            <code>{name}</code>
            <span>{description}.</span>
            <span className="lg-cell-sub">
              {PAGE_TEXT.events.collects} {fields.join(", ")}
            </span>
          </li>
        ))}
      </ul>
    </details>
  );
}

const collectTable = (
  <LegalTable
    caption={PAGE_TEXT.collect.caption}
    columns={PAGE_TEXT.collect.columns}
    rows={COLLECT.map((row) => ({
      key: row.data,
      cells: [
        { main: row.data, sub: row.dataSub },
        { main: row.why },
        {
          main: (
            <>
              <Tbc value={row.howLong} name={row.howLongName ?? row.data} isInCell />
              {row.server && (
                <span className="lg-cell-line">
                  On our server: <Tbc value={row.server.howLong} name={row.server.name} isInCell />
                </span>
              )}
            </>
          ),
        },
      ],
      extra: row.isEvents ? <EventsList /> : undefined,
    }))}
  />
);

const processorsTable = (
  <LegalTable
    caption={PAGE_TEXT.processors.caption}
    columns={PAGE_TEXT.processors.columns}
    rows={PROCESSORS.map((processor) => {
      const who = processor.name ?? processor.label ?? processor.role;
      return {
        key: processor.role,
        cells: [
          { main: who, sub: processor.chosen && processor.name ? undefined : PAGE_TEXT.processors.beingChosen },
          { main: processor.role },
          { main: <Tbc value={processor.region} name={`${who}: where data is stored`} isInCell /> },
        ],
      };
    })}
  />
);

/** Breaks only after ":" or "-", so "rl:check:abandon-queue" never splits mid-word. */
const StorageKey = ({ name }: { name: string }) => (
  <code className="lg-key">
    {name.split(/(?<=[:-])/).map((part, i) => (
      <Fragment key={i}>
        {i > 0 && <wbr />}
        {part}
      </Fragment>
    ))}
  </code>
);

const storageTable = (
  <LegalTable
    caption={PAGE_TEXT.storage.caption}
    columns={PAGE_TEXT.storage.columns}
    rows={STORAGE.map(({ key, where, why, lifetime }) => ({
      key,
      cells: [{ main: <StorageKey name={key} /> }, { main: where }, { main: why }, { main: lifetime }],
    }))}
  />
);

export function PrivacyPage() {
  return (
    <LegalShell
      doc={privacy}
      path="/privacy"
      blocks={{
        ...company,
        "collect-table": collectTable,
        "processors-table": processorsTable,
        "storage-table": storageTable,
        "rights-reply-time": <Tbc value={LEGAL.rightsReplyTime} name="Reply time for data requests" />,
        "minimum-age": <Tbc value={LEGAL.minimumAge} name="Minimum age" />,
        changes: <ChangesLog changes={privacy.changes} />,
      }}
    />
  );
}

// ---------------------------------------------------------------- /terms

const payments = PROCESSORS.find(({ role }) => role === "Payments and receipts");

function AccessCard() {
  return (
    <dl className="tp-card lg-dl">
      <div>
        <dt>{PAGE_TEXT.access.access}</dt>
        <dd>{PAGE_TEXT.access.months}</dd>
      </div>
      <div>
        <dt>{PAGE_TEXT.access.renewal}</dt>
        {/* PRICING.renews is false: values.ts fails the build otherwise. */}
        <dd>{PAGE_TEXT.access.none}</dd>
      </div>
    </dl>
  );
}

function Liability() {
  if (LEGAL.liability) return <Prose text={LEGAL.liability} />;
  return (
    <p className="lg-tbc-card">
      {PAGE_TEXT.liabilityOpen} <Tbc value={null} name="Liability wording" isInCell />
    </p>
  );
}

export function TermsPage() {
  return (
    <LegalShell
      doc={terms}
      path="/terms"
      blocks={{
        ...company,
        "access-card": <AccessCard />,
        "payment-provider": <Tbc value={payments?.name ?? null} name="Payment provider" />,
        tax: <Tbc value={LEGAL.taxHandling} name="Tax handling" />,
        liability: <Liability />,
        "governing-law": <Tbc value={LEGAL.governingLaw} name="Governing law" />,
        changes: <ChangesLog changes={terms.changes} />,
      }}
    />
  );
}
