import "./exam-day.css";
import Link from "next/link";
import { DayWatch } from "@/components/home-screen/DayWatch";
import type { ExamPageData } from "@/data/exams/types";
import { After } from "./After";
import { BookIt, InShort, InTheExam, LastDays, Tips } from "./Cards";
import { DateForm } from "./DateForm";
import { NotReady } from "./NotReady";
import { TitleFocus } from "./TitleFocus";
import type { ExamAnswer, ExamDayView } from "./types";

type ExamDayProps = {
  exam: ExamPageData;
  view: ExamDayView;
  /** Chosen on home, for the day after. */
  asked: ExamAnswer | null;
};

function Face({ exam, view, asked }: ExamDayProps) {
  switch (view.face) {
    case "no-plan":
      return (
        <section className="exam-day-card" aria-labelledby="exam-day-title">
          <h1 id="exam-day-title" tabIndex={-1} data-exam-day-title="" className="exam-day-title exam-day-title-small">
            When is your exam?
          </h1>
          <p className="exam-day-line">You set the date with your plan. Three short questions.</p>
          <Link href={view.startHref} prefetch={false} className="exam-day-button">
            Set up your plan
          </Link>
        </section>
      );
    case "no-date":
      return (
        <section className="exam-day-card" aria-label="Your exam date">
          <h1 tabIndex={-1} data-exam-day-title="" className="exam-day-sr">
            You have no exam date yet
          </h1>
          <DateForm
            saveTo={view.saveTo}
            today={view.today}
            start={{ examDate: null, noDate: false }}
            note={view.targetDate ? `Without a date, your plan works towards ${view.targetDate}.` : "Your plan moves with it."}
          />
        </section>
      );
    case "today":
      return (
        <section className="exam-day-card exam-day-roomy" aria-labelledby="exam-day-title">
          <h1 id="exam-day-title" tabIndex={-1} data-exam-day-title="" className="exam-day-title exam-day-title-small">
            Today. You&apos;ve done the work.
          </h1>
          <Tips />
        </section>
      );
    case "not-ready":
      return (
        <>
          <NotReady key={view.examDate} line={view.line} date={view.date} saveTo={view.saveTo} today={view.today} practiseHref={view.practiseHref} />
          <div className="exam-day-columns">
            <div>
              <LastDays days={view.days} />
              <InTheExam />
            </div>
            <InShort exam={exam} />
          </div>
        </>
      );
    case "before":
      return (
        <>
          <header className="exam-day-head">
            <p className="exam-day-eyebrow">{view.examName}</p>
            <h1 tabIndex={-1} data-exam-day-title="" className="exam-day-title">
              {view.title}
            </h1>
            <p className="exam-day-sub">{view.date}</p>
          </header>
          <div className="exam-day-columns">
            <BookIt href={exam.bookingUrl} />
            <InShort exam={exam} />
            <LastDays days={view.days} />
            <InTheExam />
          </div>
        </>
      );
    case "after":
      return <After key={view.saveTo.examDate} view={view} asked={asked} />;
  }
}

/** Two faces: before the exam date, a calm way to book and arrive; after it, "How did it go?". */
export function ExamDay(props: ExamDayProps) {
  const { face, saveTo, timeZone } = props.view;
  const isWide = face === "before" || face === "not-ready";
  return (
    <main className="exam-day">
      <div className="exam-day-in" data-wide={isWide ? "" : undefined}>
        <Face {...props} />
        <p className="exam-day-small">Independent. Not affiliated with Salesforce.</p>
      </div>
      <TitleFocus watch={`${face} ${saveTo.examDate}`} />
      <DayWatch timeZone={timeZone} />
    </main>
  );
}
