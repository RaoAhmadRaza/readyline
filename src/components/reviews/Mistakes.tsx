"use client";

import { useState } from "react";
import { ChevronUpIcon } from "@/components/mock-exam/icons";
import { RichText } from "@/components/question/RichText";
import { Empty, ListIcon } from "./Empty";
import type { MistakesView } from "./types";
import { useStart } from "./useStart";

const REASON = "reviews-mistakes-reason";

export function Mistakes({ exam, view }: { exam: string; view: MistakesView }) {
  const { title, cleared, groups, atOnce } = view;
  const [chosen, setChosen] = useState("");
  const { start, isOffline, busy, hasFailed, hasChanged } = useStart(exam);
  // The chosen section may have been cleared since.
  const section = groups.some(({ slug }) => slug === chosen) ? chosen : "";
  const shown = groups.filter(({ slug }) => !section || slug === section);
  const count = shown.reduce((sum, { rows }) => sum + rows.length, 0);

  if (groups.length === 0) {
    return (
      <>
        <Empty icon={<ListIcon />}>{title}</Empty>
        {cleared && <p className="reviews-cleared">{cleared}</p>}
      </>
    );
  }
  return (
    <>
      <h1 className="reviews-title" tabIndex={-1}>
        {title}
      </h1>
      {cleared && <p className="reviews-cleared">{cleared}</p>}
      <div className="reviews-bar">
        <div className="reviews-select">
          <select aria-label="Section" value={section} onChange={(event) => setChosen(event.target.value)}>
            <option value="">All sections</option>
            {groups.map(({ slug, name }) => (
              <option key={slug} value={slug}>
                {name}
              </option>
            ))}
          </select>
          <ChevronUpIcon />
        </div>
        <p id={REASON} role="status" className="reviews-reason">
          {isOffline
            ? "Connect to practise these."
            : hasFailed
              ? "We couldn't open these questions. Try again."
              : hasChanged
                ? "This list has changed. It's up to date now."
                : count > atOnce && <span className="reviews-quiet">{atOnce} at a time</span>}
        </p>
        <button
          type="button"
          className="reviews-button"
          aria-disabled={isOffline || undefined}
          aria-describedby={REASON}
          aria-busy={busy !== null || undefined}
          onClick={() => start({ from: "mistakes", section: section || undefined })}
        >
          Practise these
        </button>
      </div>
      <div className="reviews-groups">
        {shown.map(({ slug, name, rows }) => (
          <section key={slug} className="reviews-card reviews-group" aria-labelledby={`reviews-${slug}`}>
            <div className="reviews-group-head">
              <h2 id={`reviews-${slug}`} className="reviews-heading">
                {name}
              </h2>
              <p>
                {rows.length} {rows.length === 1 ? "question" : "questions"}
              </p>
            </div>
            <ul>
              {rows.map(({ id, text, topic, missed, isDue, when }) => (
                <li key={id} className="reviews-row">
                  <div className="reviews-words">
                    <p className="reviews-text">
                      <RichText text={text} />
                    </p>
                    <p className="reviews-detail">{topic}</p>
                  </div>
                  <p className="reviews-missed">{missed}</p>
                  <p className="reviews-when" data-due={isDue || undefined}>
                    {when}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
