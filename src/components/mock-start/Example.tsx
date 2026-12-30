import Link from "next/link";
import { EyeIcon } from "@/components/mock-exam/icons";
import { FlagMarkIcon, RuleOutIcon } from "@/components/question/icons";
import { SmallSwitch } from "@/components/ready-switch/SmallSwitch";
import type { ExamPageData } from "@/data/exams/types";
import { EXAMPLE_MOCK, EXAMPLE_PICK, EXAMPLE_SQUARES, exampleResult } from "./exampleData";

const LETTERS = "ABCDEF";
const { n, clock, current, flagged, blank } = EXAMPLE_MOCK;
const TOTAL = EXAMPLE_SQUARES.length;

const Legend = ({ look, label, count }: { look: "answered" | "flagged" | "blank"; label: string; count: number }) => (
  <p className="mock-start-legend">
    <span className="mock-start-square" data-answered={look !== "blank" || undefined} data-flagged={look === "flagged" || undefined} />
    <span>{label}</span>
    <b>{count}</b>
  </p>
);

function MockScreen({ question }: { question: ExamPageData["question1"] }) {
  return (
    <>
      <div className="mock-start-example-bar">
        <span className="mock-start-example-name">Mock {n}</span>
        <span className="mock-start-lcd mock-start-lcd-small">{clock}</span>
        <span className="mock-start-example-eye">
          <EyeIcon />
          <span>Hide clock</span>
        </span>
        <span className="mock-start-example-finish">Finish</span>
      </div>
      <div className="mock-start-example-page">
        <div className="mock-start-example-question">
          <div className="mock-start-example-top">
            <span className="mock-start-example-number">
              Question {current} of {TOTAL}
            </span>
            <span className="mock-start-example-flag">
              <FlagMarkIcon isFilled />
              Flagged
            </span>
          </div>
          <p className="mock-start-example-text">{question.text}</p>
          {question.options.map(({ id, text, isCode }, i) => (
            <div key={id} className="mock-start-example-option" data-picked={i === EXAMPLE_PICK || undefined}>
              <span className="mock-start-example-letter">{LETTERS[i]}</span>
              <span data-code={isCode || undefined}>{text}</span>
              <RuleOutIcon />
            </div>
          ))}
        </div>
        <div className="mock-start-example-aside">
          <div className="mock-start-example-grid">
            {EXAMPLE_SQUARES.map((square) => (
              <span
                key={square}
                className="mock-start-square"
                data-answered={!blank.includes(square) || undefined}
                data-flagged={flagged.includes(square) || undefined}
                data-current={square === current || undefined}
              >
                {String(square).padStart(2, "0")}
              </span>
            ))}
          </div>
          <Legend look="answered" label="Answered" count={TOTAL - blank.length} />
          <Legend look="flagged" label="Flagged" count={flagged.length} />
          <Legend look="blank" label="Blank" count={blank.length} />
        </div>
      </div>
    </>
  );
}

/** What full access gives, shown with the exam's free question and a sample result. Pictures: nothing in them can be pressed. */
export function Example({ exam, href }: { exam: ExamPageData; href: string }) {
  const result = exampleResult(exam);
  return (
    <section className="mock-start-free">
      <div className="mock-start-examples">
        <div className="mock-start-example">
          <p className="sr-only">
            Example of the mock screen: a clock, question {current} of {TOTAL} with four options, and a grid of all {TOTAL} questions.
          </p>
          <div inert aria-hidden="true">
            <span className="mock-start-pill mock-start-example-tag">Example</span>
            <MockScreen question={exam.question1} />
          </div>
        </div>
        <div className="mock-start-example">
          <p className="sr-only">
            Example of a result: {result.right} of {result.total}. {result.title.join(" ")}
          </p>
          <div inert aria-hidden="true">
            <span className="mock-start-pill mock-start-example-tag">Example</span>
            <div className="mock-start-example-answer">
              <SmallSwitch isReady={result.isReady} />
              <p className="mock-start-example-says">
                <span>{result.title[0]}</span> <span>{result.title[1]}</span>
              </p>
            </div>
            <span className="mock-start-lcd mock-start-lcd-score">
              {result.right}
              <i />
              {result.total}
            </span>
            <p className="mock-start-example-words">{result.words}</p>
          </div>
        </div>
      </div>
      <div className="mock-start-offer">
        <h2 className="mock-start-heading">Full mocks come with full access</h2>
        <Link href={href} prefetch={false} className="mock-start-button">
          See what you get
        </Link>
      </div>
    </section>
  );
}
