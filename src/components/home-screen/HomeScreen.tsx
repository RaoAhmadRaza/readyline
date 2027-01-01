import type { ReactNode } from "react";
import { CalendarIcon } from "@/components/plan-preview/icons";
import { readyAnswer } from "@/lib/ready";
import { Arrive } from "./Arrive";
import { BigCard } from "./BigCard";
import { DayAfter } from "./DayAfter";
import { DayWatch } from "./DayWatch";
import { GoLink } from "./GoLink";
import { HeaderLine } from "./HeaderLine";
import "./home-screen.css";
import { LinkCard } from "./LinkCard";
import { examQuestionId, FIRST_SET, homeState, longDay, movedId, movedLine, pageHref, passedWords, practiceHref, setHref, type HomeFacts, type HomeState } from "./logic";
import { MockRunning } from "./MockRunning";
import { Notice } from "./Notice";
import { ReadyCard, ReadyMain } from "./ReadyCard";
import { TodayCard } from "./TodayCard";
import { WeakCard } from "./WeakCard";

const EXAM_TIPS = ["Answer every question.", "Flag and move on when stuck.", "Use the last minutes for flagged ones."];
/** One card and nothing to look at beside it. */
const SINGLE: HomeState[] = ["mock", "exam-day"];
/** Days on which the plan runs as usual. */
const PLAN_DAYS: HomeState[] = ["today", "done", "rest"];
/** A set that was started can wait on any day before the exam. */
const CONTINUE_DAYS: HomeState[] = [...PLAN_DAYS, "first", "no-plan", "ready"];

function DatePassed({ facts }: { facts: HomeFacts }) {
  const { title, action } = passedWords(facts.plan!.isTarget);
  return (
    <BigCard title={title}>
      <GoLink href={pageHref(facts.exam, "my-plan")} className="hs-link hs-link-big">
        {action}
      </GoLink>
    </BigCard>
  );
}

/** The card that leads the page. */
function MainCard({ state, facts }: { state: HomeState; facts: HomeFacts }) {
  const { exam, plan, runningMock, mocks, today } = facts;
  switch (state) {
    case "mock": {
      const { id, n, endsAt, now } = runningMock!;
      return <MockRunning n={n} endsAt={endsAt} now={now} href={`${pageHref(exam, "mocks")}/${id}`} />;
    }
    case "exam-day":
      return (
        <BigCard title="Today. You've done the work.">
          <ul className="hs-tips">
            {EXAM_TIPS.map((tip) => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>
        </BigCard>
      );
    case "after":
      return (
        <DayAfter key={exam.slug} id={examQuestionId(plan!.examDate)} href={pageHref(exam, "exam-day")}>
          <DatePassed facts={facts} />
        </DayAfter>
      );
    case "after-closed":
      return <DatePassed facts={facts} />;
    case "ended":
      return (
        <BigCard title="Your access ended." line="Results, reviews and the guide are still here.">
          <GoLink href={pageHref(exam, "mocks")} className="hs-link hs-link-big">
            See your results
          </GoLink>
        </BigCard>
      );
    case "no-plan":
      return (
        <BigCard title="You don't have a plan yet." line="Three short questions make one.">
          <GoLink href={`/start?exam=${exam.slug}`} className="hs-button hs-button-wide">
            Set up your plan
          </GoLink>
        </BigCard>
      );
    case "ready":
      return <ReadyMain answer={readyAnswer(mocks, exam, today)!} exam={exam} />;
    case "first":
      return (
        <BigCard title="Start here: your first practice set." line={`${FIRST_SET.questions} questions · ${FIRST_SET.minutes} min`}>
          <GoLink href={practiceHref(exam, plan!.topSection, FIRST_SET.questions)} className="hs-button hs-button-wide">
            Start practice
          </GoLink>
        </BigCard>
      );
    case "rest":
      return (
        <BigCard title="Nothing planned today. Enjoy it.">
          <GoLink href={practiceHref(exam, undefined, FIRST_SET.questions)} className="hs-link hs-link-big">
            Do {FIRST_SET.questions} questions anyway
          </GoLink>
        </BigCard>
      );
    case "done":
    case "today":
      return <TodayCard facts={facts} isMain />;
  }
}

const Left = ({ children, id }: { children: ReactNode; id?: string }) => (
  <div id={id} className="hs-left">
    {children}
  </div>
);
const Right = ({ children }: { children: ReactNode }) => <div className="hs-right">{children}</div>;

/** What stands beside and under the main card, in the order a phone shows it. */
function SideCards({ state, facts }: { state: HomeState; facts: HomeFacts }) {
  const { exam, plan, mocks, today, tasks, access } = facts;
  const nextMock = PLAN_DAYS.includes(state) ? plan?.nextMock : null;
  const isReady = state === "ready";
  return (
    <>
      {isReady ? (
        tasks.length > 0 && (
          <Right>
            <TodayCard facts={facts} isMain={false} />
          </Right>
        )
      ) : (
        <Right>
          <ReadyCard answer={readyAnswer(mocks, exam, today)} exam={exam} latest={mocks.at(-1)} />
        </Right>
      )}
      <Left>
        <WeakCard facts={facts} />
      </Left>
      {nextMock && (
        <Right>
          <LinkCard href={pageHref(exam, "mocks")} label="Next mock" icon={<CalendarIcon />}>
            Mock {nextMock.n} · {nextMock.date === today ? "Today" : longDay(nextMock.date)}
          </LinkCard>
        </Right>
      )}
      {access === "free" && (
        <Left>
          <LinkCard href="/pricing">See what full access adds</LinkCard>
        </Left>
      )}
    </>
  );
}

type HomeScreenProps = { facts: HomeFacts; /** The last card closed on this device. */ closedId?: string };

/** The home screen: what to do today, am I ready, what is still weak. */
export function HomeScreen({ facts, closedId }: HomeScreenProps) {
  const { exam, moved, unfinishedSet, mocks, check, timeZone } = facts;
  const state = homeState(facts, closedId);
  const isPlanDay = PLAN_DAYS.includes(state);
  const isSingle = SINGLE.includes(state);
  // Two one-sentence cards fit side by side on a phone.
  const isPair = state === "first" && mocks.length === 0 && !check;
  return (
    <Arrive data-single={isSingle ? "" : undefined}>
      <div className="hs-in">
        <HeaderLine facts={facts} />
        {isPlanDay && moved && closedId !== movedId(moved) && (
          <Notice key={`${exam.slug}-${movedId(moved)}`} id={movedId(moved)} icon={<CalendarIcon />}>
            {movedLine(moved)}
          </Notice>
        )}
        <div className="hs-cards" data-pair={isPair ? "" : undefined}>
          {/* A saved plan returns to /home#plan. */}
          <Left id="plan">
            <MainCard state={state} facts={facts} />
            {CONTINUE_DAYS.includes(state) && unfinishedSet && (
              <LinkCard href={setHref(exam, unfinishedSet.id)} label="Continue">
                {unfinishedSet.name}
                {exam.sections.some(({ name }) => name === unfinishedSet.name) && " set"}, question {unfinishedSet.at} of {unfinishedSet.size}
              </LinkCard>
            )}
          </Left>
          {!isSingle && <SideCards state={state} facts={facts} />}
        </div>
      </div>
      <DayWatch timeZone={timeZone} />
    </Arrive>
  );
}
