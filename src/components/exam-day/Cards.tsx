import { ExternalIcon } from "@/components/explained/icons";
import { fullDate } from "@/components/checkout/logic";
import type { ExamPageData } from "@/data/exams/types";
import { examFacts, STEPS, TIPS } from "./logic";
import type { DayLine } from "./types";

export const BookIt = ({ href }: { href: string }) => (
  <section className="exam-day-card" aria-labelledby="exam-day-book">
    <h2 id="exam-day-book">Book it</h2>
    <ol className="exam-day-steps">
      {STEPS.map((step, i) => (
        <li key={step}>
          <span className="exam-day-number" aria-hidden="true">
            {i + 1}
          </span>
          {step}
        </li>
      ))}
    </ol>
    <a href={href} target="_blank" rel="noopener" className="exam-day-button exam-day-wide" aria-describedby="exam-day-new-tab">
      Book on the official site <ExternalIcon />
    </a>
    <p id="exam-day-new-tab" className="exam-day-soft">
      Opens a new tab.
    </p>
  </section>
);

export const InShort = ({ exam }: { exam: ExamPageData }) => (
  <section className="exam-day-card" aria-labelledby="exam-day-short">
    <h2 id="exam-day-short">The exam in short</h2>
    <ul className="exam-day-facts">
      {examFacts(exam).map(({ big, small }) => (
        <li key={small}>
          <b>{big}</b> {small}
        </li>
      ))}
    </ul>
    <p className="exam-day-soft">Checked on {fullDate(`${exam.factsCheckedAt} UTC`)}</p>
    <p className="exam-day-official">
      ID, rules and fees can change.
      <a href={exam.factsSource.url} target="_blank" rel="noopener" className="exam-day-link">
        See the official page <ExternalIcon />
        <span className="exam-day-sr">(opens a new tab)</span>
      </a>
    </p>
  </section>
);

export const LastDays = ({ days }: { days: DayLine[] }) => (
  <section className="exam-day-card" aria-labelledby="exam-day-last">
    <h2 id="exam-day-last">The last days</h2>
    <ul className="exam-day-days">
      {days.map(({ date, day, text }) => (
        <li key={date}>
          <time dateTime={date}>{day}</time> <span>{text}</span>
        </li>
      ))}
    </ul>
  </section>
);

export const Tips = () => (
  <ul className="exam-day-tips">
    {TIPS.map((tip) => (
      <li key={tip}>{tip}</li>
    ))}
  </ul>
);

export const InTheExam = () => (
  <section className="exam-day-card" aria-labelledby="exam-day-in">
    <h2 id="exam-day-in">In the exam</h2>
    <Tips />
  </section>
);
