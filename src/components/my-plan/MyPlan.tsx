"use client";

import "@/components/plan-preview/preview.css";
import "@/components/home-screen/home-screen.css";
import "./my-plan.css";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { sendJson } from "@/components/app-dialog/useSending";
import { AlertIcon } from "@/components/contact/icons";
import { checkoutPath } from "@/components/checkout/logic";
import { DayWatch } from "@/components/home-screen/DayWatch";
import { GoLink } from "@/components/home-screen/GoLink";
import { DoneIcon } from "@/components/home-screen/icons";
import { Notice } from "@/components/home-screen/Notice";
import { noteFailure } from "@/components/offline/connection";
import { ChangeDate, ChangeDays } from "@/components/plan-change/PlanDialog";
import { CalendarIcon } from "@/components/plan-preview/icons";
import { SummaryCard } from "@/components/plan-preview/SummaryCard";
import { QUESTION_BANK } from "@/config/questionBank";
import { TimeCheck } from "@/components/plan-preview/TimeCheck";
import type { RebuildChange } from "@/components/plan-preview/usePlan";
import { WeekStrip } from "@/components/plan-preview/WeekStrip";
import { Fold } from "./Fold";
import type { MyPlanView } from "./logic";
import { PlanTask } from "./PlanTask";
import { useTicks } from "./useTicks";

type SavedView = Exclude<MyPlanView, { state: "no-plan" }>;
type PlanView = Extract<MyPlanView, { state: "plan" }>;
type Dialog = "date" | "add-date" | "days";

function Week({ view }: { view: PlanView }) {
  const { exam, sample, version, week, tasks, isLastWeek } = view;
  const { shown, isOffline, hasFailed, tick, retry } = useTicks({ exam: exam.slug, sample, plan: version });
  return (
    <div className="my-plan-week">
      <WeekStrip
        days={week}
        isLastWeek={isLastWeek && view.examDate !== null}
        examName={exam.name}
        title="This week"
        renderTask={(date, index) => {
          const task = tasks[date][index];
          return <PlanTask task={task} isDone={shown[task.id] ?? task.isDone} onTick={(isDone) => tick(task.id, isDone)} />;
        }}
      />
      {week.some((day) => day.tasks.length > 0) && (
        <p className="my-plan-hint">
          {isOffline ? "Your ticks are kept and sent when you're back." : "Reviews, practice and mocks tick themselves. Tick reading when you finish it."}
        </p>
      )}
      <p role="status" className="my-plan-failed">
        {hasFailed && (
          <>
            <AlertIcon />
            <span>
              <b>Couldn&apos;t save.</b>{" "}
              <button type="button" className="my-plan-link" onClick={retry}>
                Try again
              </button>
            </span>
          </>
        )}
      </p>
    </div>
  );
}

const Later = ({ weeks }: { weeks: PlanView["later"] }) => (
  <section aria-labelledby="my-plan-later">
    <h2 id="my-plan-later" className="pp-h2">
      Later weeks
    </h2>
    <div className="my-plan-folds">
      {weeks.map(({ range, label, days }) => (
        <Fold key={range} range={range} label={label}>
          <ul className="my-plan-rows">
            {days.map(({ date, note, isExam, tasks }) => (
              <li key={date}>
                <span className="my-plan-range">{date}</span>
                <span className="my-plan-row-tasks">
                  {note && (isExam ? <b>{note}</b> : <span>{note}</span>)}
                  {tasks.map((task) => (
                    <span key={task.id} className="my-plan-row-task">
                      <GoLink href={task.href} className="my-plan-row-link">
                        {task.words}
                        {task.isDone && <span className="my-plan-minutes"> · Done</span>}
                      </GoLink>
                      <span className="my-plan-minutes">{task.minutes} min</span>
                    </span>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </Fold>
      ))}
    </div>
  </section>
);

function Done({ done: { range, rows } }: Pick<SavedView, "done">) {
  if (!range) return null;
  return (
    <section aria-labelledby="my-plan-done">
      <h2 id="my-plan-done" className="pp-h2">
        Done
      </h2>
      <div className="my-plan-folds">
        <Fold range="Before today" label={range}>
          <ul className="my-plan-rows">
            {rows.map(({ date, line, isTicked }) => (
              <li key={date}>
                <span className="my-plan-range">{date}</span>
                <span>{line}</span>
                {isTicked && (
                  <span className="my-plan-row-tick">
                    <DoneIcon />
                    <span className="sr-only">Done.</span>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </Fold>
      </div>
    </section>
  );
}

const ChangeButton = ({ what, onClick }: { what: string; onClick: () => void }) => (
  <button type="button" className="my-plan-link" aria-haspopup="dialog" onClick={onClick}>
    Change<span className="sr-only"> {what}</span>
  </button>
);

function ChangeCard({ view, onOpen }: { view: SavedView; onOpen: (dialog: Dialog) => void }) {
  return (
    <section aria-labelledby="my-plan-change" className="my-plan-card">
      <h2 id="my-plan-change" className="pp-h2">
        Change my plan
      </h2>
      <dl className="my-plan-change">
        <div>
          <dt>Exam date</dt>
          <dd>{view.date}</dd>
          <dd>
            <ChangeButton what="exam date" onClick={() => onOpen("date")} />
          </dd>
        </div>
        <div>
          <dt>Study days</dt>
          <dd>
            {view.studyDays}
            {view.state === "passed" && <span className="my-plan-note">Change your exam date first.</span>}
          </dd>
          {view.state === "plan" && (
            <dd>
              <ChangeButton what="study days" onClick={() => onOpen("days")} />
            </dd>
          )}
        </div>
      </dl>
    </section>
  );
}

const Card = ({ title, line, children }: { title: string; line?: string | null; children: ReactNode }) => (
  <section aria-labelledby="my-plan-title" className="my-plan-card">
    <h1 id="my-plan-title" tabIndex={-1} data-home-title="" className="my-plan-title">
      {title}
    </h1>
    {line && <p>{line}</p>}
    <p className="my-plan-action">{children}</p>
  </section>
);

/** Only when time is short. It keeps its words while it closes. */
function Tight({ view, onChange, onOpen }: { view: PlanView; onChange: (change: RebuildChange) => Promise<boolean>; onOpen: (dialog: Dialog) => void }) {
  const { notice } = view;
  const [last, setLast] = useState(notice);
  if (notice && notice !== last) setLast(notice);
  return last && <TimeCheck notice={last} isOpen={notice !== null} setupHref="" onRebuild={onChange} onChangeTimes={() => onOpen("days")} />;
}

function Saved({ view, closedId }: { view: SavedView; closedId?: string }) {
  const { exam, sample } = view;
  const router = useRouter();
  const [open, setOpen] = useState<Dialog | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const of = { exam: exam.slug, sample };
  const close = () => setOpen(null);
  const changed = () => {
    setAnnouncement("Plan updated.");
    router.refresh();
  };
  const saved = () => {
    close();
    changed();
  };
  /** From the time check: another date, or the best plan that fits. */
  async function change({ examDate, mode }: RebuildChange) {
    setAnnouncement("");
    try {
      await sendJson("PUT", "/api/account/plan", { ...of, ...(examDate ? { examDate } : { mode }) });
      changed();
      return true;
    } catch (error) {
      console.error("[my plan: change]", error);
      noteFailure(error);
      setAnnouncement("We couldn't update the plan. Try again.");
      return false;
    }
  }
  const mintButton = (label: string) => (
    <button type="button" className="pp-pill pp-pill-mint" aria-haspopup="dialog" onClick={() => setOpen("add-date")}>
      {label}
    </button>
  );

  return (
    <>
      {view.state === "plan" ? (
        <>
          {view.moved && closedId !== view.moved.id && (
            <Notice key={view.moved.id} id={view.moved.id} icon={<CalendarIcon />}>
              {view.moved.line}
            </Notice>
          )}
          <SummaryCard
            plan={view.summary}
            examName={exam.name}
            setupHref=""
            saved={{ title: view.title, mocksLeft: view.mocksLeft, foot: view.examDate === null && <p className="my-plan-action">{mintButton("Add my exam date")}</p> }}
          />
          <Tight view={view} onChange={change} onOpen={setOpen} />
          <Week key={view.version} view={view} />
          {view.later.length > 0 && <Later weeks={view.later} />}
        </>
      ) : (
        <Card title={view.title} line={view.line}>
          {view.askHref ? (
            <GoLink href={view.askHref} className="pp-pill pp-pill-mint">
              Tell us how it went
            </GoLink>
          ) : (
            mintButton(view.action)
          )}
        </Card>
      )}
      <Done done={view.done} />
      <ChangeCard view={view} onOpen={setOpen} />
      {/* PROPOSAL: the words are docs/screens/22-my-plan.md's. */}
      {view.state === "plan" && view.isFree && (
        <section aria-label="Full access" className="my-plan-card my-plan-access">
          <p>
            With full access to {exam.name}: every practice question and {QUESTION_BANK.mocks} mocks.
          </p>
          <GoLink href={checkoutPath([exam.slug])} className="pp-pill pp-pill-outline">
            See full access
          </GoLink>
        </section>
      )}
      <p role="status" className="my-plan-status" data-failed={announcement.startsWith("We") || undefined}>
        {announcement}
      </p>
      <ChangeDate of={of} start={{ examDate: view.examDate, today: view.today, isAdding: open === "add-date" }} isOpen={open === "date" || open === "add-date"} onClose={close} onSaved={saved} />
      <ChangeDays of={of} start={view.minutes} isOpen={open === "days"} onClose={close} onSaved={saved} />
    </>
  );
}

export function MyPlan({ view, closedId, className }: { view: MyPlanView; /** The last notice closed on this device. */ closedId?: string; className: string }) {
  return (
    <main className={`pp my-plan ${className}`}>
      <div className="my-plan-in">
        {view.state === "no-plan" ? (
          <Card title="Three short questions and you have a plan.">
            <GoLink href={`/start?exam=${view.exam.slug}`} className="pp-pill pp-pill-mint">
              Make my plan
            </GoLink>
          </Card>
        ) : (
          <Saved view={view} closedId={closedId} />
        )}
        <p className="my-plan-independent">Independent. Not affiliated with Salesforce.</p>
      </div>
      <DayWatch timeZone={view.timeZone} />
    </main>
  );
}
