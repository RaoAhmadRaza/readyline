import Link from "next/link";
import { formatDate, type SectionFile } from "../guide-section/content";
import { MoreTopics } from "./MoreTopics";

const SHOWN_TOPICS = 5;

/**
 * One exam section. The name's link stretches over the whole card (::after), and the topic links and the toggle
 * sit above it, so nothing nests. The pre-paint script writes the "at risk" tag and data-top, hence
 * suppressHydrationWarning on what it touches.
 */
export function SectionCard({ exam, section }: { exam: string; section: SectionFile }) {
  const id = `guide-${section.section}`;
  const href = `/exams/${exam}/guide/${section.section}`;
  const isPublished = section.status === "published";

  return (
    <article className="guide-card" data-g-card={section.section} data-status={section.status} suppressHydrationWarning>
      <div className="guide-card-top">
        <span id={`${id}-weight`} className="guide-badge">
          {section.weightPct}% of the exam
        </span>
        <span className="guide-qs" aria-hidden="true">
          ≈ {section.approxQuestions} questions
        </span>
        <span id={`${id}-qs`} className="sr-only">
          about {section.approxQuestions} questions
        </span>
        {isPublished && (
          <span className="guide-risk-slot">
            <span className="guide-risk" data-g-risk="" suppressHydrationWarning>
              <span className="guide-dot" aria-hidden="true" />
              <span data-g="risk" aria-hidden="true" suppressHydrationWarning>
                0 at risk
              </span>
              <span id={`${id}-risk`} data-g="risk-sr" className="sr-only" suppressHydrationWarning>
                {" "}
              </span>
            </span>
            <span className="guide-start" aria-hidden="true">
              Start here
            </span>
          </span>
        )}
      </div>
      {section.updatedFor && <p className="guide-updated">Updated for {section.updatedFor}</p>}

      <h2 id={id} className="guide-name">
        {isPublished ? (
          <Link href={href} className="guide-name-link" aria-describedby={`${id}-weight ${id}-qs ${id}-risk`}>
            {section.title}
          </Link>
        ) : (
          section.title
        )}
      </h2>
      <p className="guide-summary">{section.summary}</p>

      {isPublished ? (
        <>
          <ul className="guide-topics">
            {section.topics.slice(0, SHOWN_TOPICS).map((topic) => (
              <li key={topic.id}>
                <Link href={`${href}#${topic.id}`} className="guide-topic">
                  {topic.title}
                  <span aria-hidden="true">→</span>
                </Link>
              </li>
            ))}
          </ul>
          {section.topics.length > SHOWN_TOPICS && (
            <MoreTopics id={`${id}-more`} topics={section.topics.slice(SHOWN_TOPICS)} base={href} />
          )}
          <footer className="guide-card-foot">
            <span>≈ {section.minutes} min read</span>
            {section.lastChecked && <span>Last checked {formatDate(section.lastChecked)}</span>}
          </footer>
        </>
      ) : (
        <p className="guide-soon">Coming soon</p>
      )}
    </article>
  );
}
