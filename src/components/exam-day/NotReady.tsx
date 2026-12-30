"use client";

import Link from "next/link";
import { useState } from "react";
import { DateForm } from "./DateForm";
import { MOVE_NOTE } from "./logic";
import { focusTitle } from "./TitleFocus";
import type { SaveTo } from "./types";

type NotReadyProps = { line: string; date: string; saveTo: SaveTo; today: string; practiseHref: string };

/** Not at the ready line with the exam close: two ways on, and no scolding. */
export function NotReady({ line, date, saveTo, today, practiseHref }: NotReadyProps) {
  const [isMoving, setMoving] = useState(false);
  return (
    <section className="exam-day-card" aria-labelledby="exam-day-title">
      <h1 id="exam-day-title" tabIndex={-1} data-exam-day-title="" className="exam-day-title exam-day-title-small">
        You&apos;re not at the ready line yet.
      </h1>
      <p className="exam-day-line">
        {line} <span>{date}</span>
      </p>
      <div className="exam-day-two">
        <button
          type="button"
          className="exam-day-button"
          data-plain={isMoving ? "" : undefined}
          aria-expanded={isMoving}
          aria-controls="exam-day-move"
          onClick={() => setMoving(!isMoving)}
        >
          Move my date
        </button>
        <Link href={practiseHref} prefetch={false} className="exam-day-button" data-plain="">
          Make the best of the days left
        </Link>
      </div>
      <div id="exam-day-move" hidden={!isMoving}>
        {isMoving && (
          <DateForm
            saveTo={saveTo}
            today={today}
            start={{ examDate: saveTo.examDate, noDate: false }}
            note={MOVE_NOTE}
            onSaved={() => {
              setMoving(false);
              focusTitle();
            }}
          />
        )}
      </div>
    </section>
  );
}
