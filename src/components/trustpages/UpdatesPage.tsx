import Link from "next/link";
import { releases, updates, updatesUpdated, type UpdateView } from "./load";
import { formatDay, groupByMonth } from "./logic";
import { RssIcon, TickIcon } from "./icons";
import { Inline } from "./Prose";
import { TrustPageLayout } from "./TrustPageLayout";
import { TrustH2 } from "./TrustShell";

const RELEASE_ID = "release-watch";

function ReleaseWatch() {
  return (
    <section className="tp-section" aria-labelledby={RELEASE_ID}>
      <TrustH2 id={RELEASE_ID}>Release watch</TrustH2>
      <ul className="tp-pills" aria-label="Salesforce releases">
        {releases.map(({ name, status, releaseDate }) => {
          const said = status === "done" ? "rechecked" : status === "in_review" ? "in review" : "upcoming";
          return (
            <li key={name} className="tp-release" data-status={status}>
              <span className="sr-only">{`${name}, ${said}${releaseDate ? `, released ${formatDay(releaseDate)}` : ""}`}</span>
              <span aria-hidden="true">
                {status === "in_review" && <span className="tp-dot" />}
                {name}
                {status === "done" && <TickIcon className="tp-release-tick" />}
                {status === "in_review" && " · in review"}
                {releaseDate && <span className="tp-release-date"> · {formatDay(releaseDate)}</span>}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="tp-fineprint">Release names and dates follow Salesforce&rsquo;s public release calendar.</p>
    </section>
  );
}

function UpdateCard({ entry }: { entry: UpdateView }) {
  const { slug, date, examLabel, title, counts, body, kind, methodAnchor, links } = entry;
  const paragraphs = body.split(/\n{2,}/);
  return (
    <article id={slug} className="tp-card tp-entry" data-arrive="" tabIndex={-1} aria-labelledby={`${slug}-title`}>
      <p className="tp-entry-meta">
        <time dateTime={date}>{formatDay(date)}</time> · {examLabel}
      </p>
      <h3 id={`${slug}-title`} className="tp-entry-title">
        {title}
      </h3>
      {counts && (
        <p className="tp-counts">
          {counts.rechecked} questions rechecked · {counts.updated} updated · {counts.retired} retired · {counts.added} added
        </p>
      )}
      {paragraphs.map((text, i) => (
        <p key={i} className={text.startsWith("Why:") ? "tp-why" : undefined}>
          <Inline text={text} />
        </p>
      ))}
      {(links.length > 0 || (kind === "rules" && methodAnchor)) && (
        <ul className="tp-entry-links">
          {links.map(({ href, label }) => (
            <li key={href}>
              <Link href={href}>{label} →</Link>
            </li>
          ))}
          {kind === "rules" && methodAnchor && (
            <li>
              <Link href={`/method#${methodAnchor}`}>The rule in Method →</Link>
            </li>
          )}
        </ul>
      )}
    </article>
  );
}

export function UpdatesPage() {
  const months = groupByMonth(updates);
  const topics = [{ id: RELEASE_ID, title: "Release watch" }, ...months.map(({ id, title }) => ({ id, title }))];
  return (
    <TrustPageLayout
      eyebrow="Updates"
      title="Updates."
      summary="What we changed after each Salesforce release and exam update."
      updated={updatesUpdated}
      topics={topics}
      action={
        <a className="tp-rss" href="/updates.xml">
          <RssIcon className="tp-rss-icon" />
          Follow by RSS
        </a>
      }
    >
      <ReleaseWatch />
      {months.length === 0 && (
        <p className="tp-card tp-empty">No updates yet. After each Salesforce release we recheck every question and log what changed here.</p>
      )}
      {months.map(({ id, title, items }) => (
        <section key={id} className="tp-section" aria-labelledby={id}>
          <TrustH2 id={id}>{title}</TrustH2>
          <div className="tp-entries">
            {items.map((entry) => (
              <UpdateCard key={entry.slug} entry={entry} />
            ))}
          </div>
        </section>
      ))}
    </TrustPageLayout>
  );
}
