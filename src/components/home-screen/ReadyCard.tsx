import { SmallSwitch } from "@/components/ready-switch/SmallSwitch";
import type { ReadyAnswer, ReadyRule } from "@/lib/ready";
import { GoLink } from "./GoLink";
import { DoneIcon } from "./icons";
import { pageHref, resultHref, type HomeExam, type HomeFacts } from "./logic";

const Rules = ({ rules }: { rules: ReadyRule[] }) => (
  <dl className="hs-rules">
    {rules.map(({ key, name, isMet, proof }) => (
      <div key={key} className="hs-rule">
        <dt>{name}</dt>
        <dd>
          {isMet && (
            <>
              <DoneIcon />
              <span className="sr-only">Met: </span>
            </>
          )}
          {proof}
        </dd>
      </div>
    ))}
  </dl>
);

type ReadyCardProps = { answer: ReadyAnswer | null; exam: HomeExam; latest: HomeFacts["mocks"][number] | undefined };

export function ReadyCard({ answer, exam, latest }: ReadyCardProps) {
  return (
    <section className="hs-card" aria-labelledby="hs-ready">
      <h2 id="hs-ready" className="hs-heading">
        Am I ready?
      </h2>
      {answer && latest ? (
        <>
          <SmallSwitch isReady={answer.isReady} />
          <p className="hs-verdict">{answer.sentence}</p>
          <Rules rules={answer.rules} />
          <GoLink href={resultHref(exam, latest)} className="hs-link">
            See your result
          </GoLink>
        </>
      ) : (
        <p className="hs-line">Your first mock answers this.</p>
      )}
    </section>
  );
}

/** Ready: the same card, leading the page. */
export const ReadyMain = ({ answer, exam }: { answer: ReadyAnswer; exam: HomeExam }) => (
  <section className="hs-card" aria-labelledby="hs-ready">
    <SmallSwitch isReady />
    <h1 id="hs-ready" tabIndex={-1} data-home-title="" className="hs-title">
      Ready. Book your exam.
    </h1>
    <GoLink href={pageHref(exam, "exam-day")} className="hs-button hs-button-wide">
      Get ready for exam day
    </GoLink>
    <Rules rules={answer.rules} />
  </section>
);
