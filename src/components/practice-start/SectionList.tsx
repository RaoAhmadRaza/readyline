"use client";

import Link from "next/link";
import { READY } from "@/config/ready";
import { countsFor } from "./logic";
import type { PracticeChoice, SectionRow, StartFacts } from "./types";

type Props = { facts: StartFacts; choice: PracticeChoice; onChange: (next: Partial<PracticeChoice>) => void };

function Strength({ strength, id }: { strength: SectionRow["strength"]; id: string }) {
  return (
    <span className="practice-start-strength" id={id}>
      <span className="practice-start-track" aria-hidden="true" data-weak={strength?.isWeak || undefined}>
        {strength && <span style={{ width: `${strength.pct}%` }} />}
        <i style={{ left: `${READY.sectionMinPct}%` }} />
      </span>
      {strength ? (
        <span className="practice-start-pct">
          <b>{strength.pct}%</b>
          {strength.isWeak && (
            <span className="practice-start-weak">
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M8 1.5 15 14H1L8 1.5Zm-1 5v3.5h2V6.5H7Zm0 4.7V13h2v-1.8H7Z" fillRule="evenodd" />
              </svg>
              Weak
            </span>
          )}
          {strength.isEarly && <span className="practice-start-early">Early estimate</span>}
        </span>
      ) : (
        <span className="practice-start-pct">Not measured yet</span>
      )}
    </span>
  );
}

/** "All sections" first, then each section; the chosen one opens to its topics. */
export function SectionList({ facts, choice, onChange }: Props) {
  const { rows, exam } = facts;
  const all = countsFor(rows, "all");
  const seenAll = (total: number) => (
    <p className="practice-start-seen">
      You&apos;ve seen all {total}. Practise them again, or <Link href={`/exams/${exam.slug}/reviews`}>clear your mistakes</Link>.
    </p>
  );
  const radio = (slug: string) => ({
    type: "radio" as const,
    name: "practice-section",
    className: "practice-start-radio",
    checked: choice.section === slug,
    onChange: () => onChange({ section: slug, topic: null }),
    "aria-labelledby": `practice-start-name-${slug}`,
    "aria-describedby": `practice-start-meta-${slug}${slug === "all" ? "" : ` practice-start-strength-${slug}`}`,
  });

  return (
    <fieldset className="practice-start-sections">
      <legend>Pick a section</legend>

      <div className="practice-start-section" data-selected={choice.section === "all" || undefined}>
        <label className="practice-start-pick">
          <input {...radio("all")} />
          <span className="practice-start-name" id="practice-start-name-all">
            All sections, mixed like the exam
          </span>
          <span className="practice-start-meta" id="practice-start-meta-all">
            {all.unseen} new of {all.total}
          </span>
        </label>
        {choice.section === "all" && all.unseen === 0 && seenAll(all.total)}
      </div>

      {rows.map(({ slug, name, weight, strength, unseen, total, topics }) => {
        const isSelected = choice.section === slug;
        return (
          <div key={slug} className="practice-start-section" data-selected={isSelected || undefined}>
            <label className="practice-start-pick">
              <input {...radio(slug)} />
              <span className="practice-start-name" id={`practice-start-name-${slug}`}>
                {name}
              </span>
              <span className="practice-start-meta" id={`practice-start-meta-${slug}`}>
                {weight}% of the exam · {unseen} new of {total}
              </span>
              <Strength strength={strength} id={`practice-start-strength-${slug}`} />
            </label>
            {isSelected && unseen === 0 && seenAll(total)}
            {isSelected && topics.length > 0 && (
              <fieldset className="practice-start-topics">
                <legend className="sr-only">Topics in {name}</legend>
                {[{ id: null, title: "All topics" }, ...topics].map(({ id, title }) => (
                  <label key={id ?? "all"} className="practice-start-topic">
                    <input type="radio" name="practice-topic" checked={choice.topic === id} onChange={() => onChange({ topic: id })} />
                    <span>{title}</span>
                  </label>
                ))}
              </fieldset>
            )}
          </div>
        );
      })}
    </fieldset>
  );
}
