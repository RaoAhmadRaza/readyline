import Link from "next/link";
import type { CSSProperties } from "react";
import { AgentforceCover } from "@/components/shop/covers/AgentforceCover";
import { B2CCover } from "@/components/shop/covers/B2CCover";
import { topSections, type ExamCard } from "./logic";

const COVERS = { b2c: B2CCover, agentforce: AgentforceCover };

/**
 * One exam. The whole card is the link: the "Try question 1" pill's ::after covers it, so the card has one tab stop.
 * The progress script sets data-rl-state and the chip numbers before React hydrates, hence suppressHydrationWarning.
 */
export function ExamCardView({ card }: { card: ExamCard }) {
  const Cover = COVERS[card.cover];
  const titleId = `exam-${card.slug}`;
  const isActive = card.status === "active";

  return (
    <article aria-labelledby={titleId} data-exam={card.slug} data-status={card.status} className="exams-card" suppressHydrationWarning>
      <div className="exams-cover">
        <Cover cloud={card.cloud} />
      </div>
      <div className="exams-body">
        <h2 id={titleId} className="exams-name">
          {card.shortName}
        </h2>
        <p className="exams-facts">{card.facts}</p>
        <p className="exams-label">Top sections</p>
        <ul className="exams-bars">
          {topSections(card.sections).map((section, i) => (
            <li key={section.name} className="exams-bar-row" style={{ "--i": i, "--w": `${section.weight}%` } as CSSProperties}>
              <span className="exams-bar-name">{section.name}</span>
              <span className="exams-bar" aria-hidden="true">
                <span className="exams-bar-fill" />
              </span>
              <span className="exams-bar-pct">{section.weight}%</span>
            </li>
          ))}
        </ul>
        <div className="exams-foot">
          <div className="exams-foot-meta">
            <p className="exams-checked">Last checked {card.factsCheckedAt}</p>
            {/* Always takes its height, so a chip appearing never moves anything. */}
            <p className="exams-chip-slot">
              {isActive && (
                <>
                  <span className="exams-chip" data-chip="check-finished">
                    Your check:{" "}
                    <span data-rl="score" suppressHydrationWarning>
                      0
                    </span>{" "}
                    of 10
                  </span>
                  <span className="exams-chip" data-chip="check-progress">
                    Check in progress, question{" "}
                    <span data-rl="question" suppressHydrationWarning>
                      1
                    </span>
                  </span>
                </>
              )}
            </p>
          </div>
          {isActive ? (
            <Link href={`/exams/${card.slug}`} className="exams-cta" aria-label={`Try question 1, ${card.shortName}`}>
              Try question 1 <span className="exams-arrow">→</span>
            </Link>
          ) : (
            <span className="exams-soon">Coming soon{card.launchDate && ` · ${card.launchDate}`}</span>
          )}
        </div>
      </div>
    </article>
  );
}
