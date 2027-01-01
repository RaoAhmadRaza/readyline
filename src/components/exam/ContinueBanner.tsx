import { InfoIcon } from "@/components/question/icons";
import { isExamOpen } from "@/data/exams/open";
import { bannerScript } from "./deviceState";
import { DismissBanner } from "./DismissBanner";
import { InlineScript } from "./InlineScript";
import { StartedAgo } from "./StartedAgo";
import { StartOver } from "./StartOver";

const QUESTIONS = 10;

/** Static all-navy on the finished variant; on the live one the banner script marks each segment done, next or todo. */
const MiniBar = ({ isLive }: { isLive?: boolean }) => (
  <span aria-hidden="true" className="exam-minibar">
    {Array.from({ length: QUESTIONS }, (_, i) => (
      <span key={i} data-rl-seg={isLive ? i + 1 : undefined} data-s={isLive ? "todo" : "done"} suppressHydrationWarning />
    ))}
  </span>
);

const Arrow = () => (
  <span aria-hidden="true" className="exam-arrow">
    →
  </span>
);

const CalendarIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" className="exam-banner-icon">
    <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
    <path d="M3.5 10h17M8 3v4M16 3v4" />
  </svg>
);

/**
 * Screen 5. Every variant is in the HTML. The page root's data-rl-state (set before this is parsed) decides which
 * one CSS shows, and the script after it writes the saved numbers, dates and links. So it is there at first paint,
 * with nothing reserved for first visits and nothing moving for returning ones.
 */
export function ContinueBanner({ slug }: { slug: string }) {
  const check = `/exams/${slug}/check`;
  const plan = `/exams/${slug}/plan`;

  return (
    <>
      <div className="exam-banner-wrap">
        <div className="exam-banner-clip">
          <section role="region" aria-label="Your saved progress" className="exam-banner">
            <p className="exam-banner-label">Your saved progress</p>
            <DismissBanner slug={slug} />

            <div data-variant="check-progress" className="exam-banner-row">
              <div className="exam-banner-text">
                <MiniBar isLive />
                <p className="exam-banner-line">
                  You’re on question{" "}
                  <span data-rl="next" suppressHydrationWarning>
                    1
                  </span>{" "}
                  of 10.
                </p>
                <p className="exam-banner-sub">
                  Started <StartedAgo /> on this device.
                </p>
              </div>
              <div className="exam-banner-actions">
                <StartOver slug={slug} />
                <a data-rl-href="continue" href={check} className="exam-btn exam-banner-btn" suppressHydrationWarning>
                  Continue <Arrow />
                </a>
              </div>
              <p data-rl-note hidden className="exam-banner-note" suppressHydrationWarning>
                <InfoIcon className="exam-banner-note-icon" />
                {/* Server text: the script swaps text, it never adds a node, or hydration fails. */}
                <span data-rl="note" suppressHydrationWarning>
                  One question was updated since you started.
                </span>
              </p>
            </div>

            <div data-variant="check-finished" className="exam-banner-row">
              <div className="exam-banner-text">
                <MiniBar />
                <p className="exam-banner-line">
                  Your check:{" "}
                  <strong>
                    <span data-rl="score" suppressHydrationWarning>
                      0
                    </span>{" "}
                    of 10
                  </strong>
                  .
                </p>
                <p data-rl="top-line" className="exam-banner-sub" suppressHydrationWarning>
                  {/* Server text, so the script's swap is a text change React accepts, not an added node. */}
                  <span data-rl="top" suppressHydrationWarning>
                    One section
                  </span>{" "}
                  is costing you the most.
                </p>
              </div>
              <div className="exam-banner-actions">
                <a href={`${check}?retake=1`} className="exam-text-button exam-banner-retake">
                  Retake with new questions
                </a>
                {isExamOpen(slug) && (
                  <a href={plan} className="exam-btn exam-btn-outline exam-banner-btn">
                    Build my plan
                  </a>
                )}
                <a data-rl-href="result" href={`${check}/result`} className="exam-btn exam-banner-btn" suppressHydrationWarning>
                  See my result <Arrow />
                </a>
              </div>
            </div>

            <div data-variant="plan" className="exam-banner-row">
              <div className="exam-banner-text exam-banner-text-icon">
                <CalendarIcon />
                <div>
                  <p className="exam-banner-line">Your plan is ready to save.</p>
                  <p data-rl="plan-line" className="exam-banner-sub" suppressHydrationWarning>
                    Your exam date is saved on this device.
                  </p>
                </div>
              </div>
              <div className="exam-banner-actions">
                <a href="/account/offer?from=plan" className="exam-btn exam-btn-outline exam-banner-btn">
                  Save it free
                </a>
                <a href={plan} className="exam-btn exam-banner-btn">
                  See my plan <Arrow />
                </a>
              </div>
            </div>
          </section>
        </div>
      </div>
      <InlineScript code={bannerScript()} />
    </>
  );
}
