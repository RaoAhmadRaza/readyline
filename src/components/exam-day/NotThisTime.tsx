import Link from "next/link";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { AlertIcon } from "@/components/contact/icons";
import type { AfterView } from "./After";
import { nextStep, readPercent, whereFrom } from "./logic";
import type { Outcome } from "./types";

type NotThisTimeProps = {
  said: ReactNode;
  view: AfterView;
  saved: Outcome;
  change: (part: "sections", next: Partial<Outcome>) => void;
  line: (part: "sections") => ReactNode;
};

export function NotThisTime({ said, view, saved, change, line }: NotThisTimeProps) {
  const { sections, accessUntil } = view;
  const next = nextStep(view.next, sections, saved.sections);
  const [typed, setTyped] = useState<Record<string, string>>(() =>
    Object.fromEntries(Object.entries(saved.sections).map(([name, percent]) => [name, String(percent)])),
  );
  /** The boxes that held something else when Save was pressed. */
  const [wrong, setWrong] = useState<string[]>([]);
  const form = useRef<HTMLFormElement>(null);

  function type(name: string, text: string) {
    setTyped({ ...typed, [name]: text });
    if (readPercent(text) !== undefined) setWrong(wrong.filter((other) => other !== name));
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const read = sections.map(({ name }, i) => ({ name, i, percent: readPercent(typed[name] ?? "") }));
    const bad = read.filter(({ percent }) => percent === undefined);
    setWrong(bad.map(({ name }) => name));
    if (bad.length > 0) return form.current?.querySelectorAll("input")[bad[0].i].focus();
    change("sections", { sections: Object.fromEntries(read.flatMap(({ name, percent }) => (typeof percent === "number" ? [[name, percent]] : []))) });
  }

  return (
    <>
      <section className="exam-day-card exam-day-roomy" aria-labelledby="exam-day-title">
        {said}
        <h1 id="exam-day-title" tabIndex={-1} data-exam-day-title="" className="exam-day-title exam-day-title-answer exam-day-title-long">
          <span>That&apos;s a hard day.</span> <span>What you know is still here.</span>
        </h1>
        <p className="exam-day-next">
          {next.from ? (
            <>
              Next step. {whereFrom(next.from)} <b>{next.section}</b>.
            </>
          ) : (
            "Next step. A few questions at a time."
          )}
        </p>
        <Link href={next.href} prefetch={false} className="exam-day-button">
          {next.section ? "Practise your weakest section" : "Go to practice"}
        </Link>
        {accessUntil && <p className="exam-day-access">Your access stays open until {accessUntil}.</p>}
      </section>
      <section className="exam-day-card exam-day-roomy" aria-labelledby="exam-day-sections">
        <p className="exam-day-soft">Optional</p>
        <h2 id="exam-day-sections" className="exam-day-heading">
          How did each section go?
        </h2>
        <p id="exam-day-copy" className="exam-day-copy">
          Copy the numbers from your result sheet. You can leave some empty.
        </p>
        <form ref={form} onSubmit={submit} noValidate>
          {sections.map(({ name }, i) => {
            const isWrong = wrong.includes(name);
            return (
              <div key={name} className="exam-day-section">
                <label htmlFor={`exam-day-section-${i}`}>{name}</label>
                <span className="exam-day-percent">
                  <input
                    id={`exam-day-section-${i}`}
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    maxLength={5}
                    value={typed[name] ?? ""}
                    aria-invalid={isWrong || undefined}
                    aria-describedby={isWrong ? `exam-day-wrong-${i}` : "exam-day-copy"}
                    onChange={(event) => type(name, event.target.value)}
                  />
                  <span aria-hidden="true">%</span>
                </span>
                {isWrong && (
                  <p id={`exam-day-wrong-${i}`} className="exam-day-failed">
                    <AlertIcon /> Use a whole number from 0 to 100.
                  </p>
                )}
              </div>
            );
          })}
          <button type="submit" className="exam-day-button" data-plain="">
            Save
          </button>
          {line("sections")}
        </form>
      </section>
    </>
  );
}
