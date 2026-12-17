import { useCallback, useRef, type MouseEvent } from "react";
import { prefersReducedMotion, useGSAP } from "@/lib/motion";
import { Lcd } from "../hero/Lcd";
import { countLcd } from "../hero/lcdMotion";
import { PIN_QUERY } from "../see-it-work/motion/setup";
import { ConnectionBanner } from "./ConnectionBanner";
import { Alert } from "./icons";
import { counts, initialMock, QUESTION_COUNT, scoreOf, WARNING_SECONDS, type MockAction } from "./mockDemo";
import { MockTimer } from "./MockTimer";
import { QuestionGrid } from "./QuestionGrid";
import { QuestionSheet } from "./QuestionSheet";
import { Roll } from "./Roll";
import { SubmitDialog } from "./SubmitDialog";
import { VERDICT, type MockDemo } from "./useMockDemo";

const SCORE = `${scoreOf(initialMock)}/${QUESTION_COUNT}`;
const CURRENT_SQUARE = "[aria-current]";
const SUBMIT = "[data-submit]";

/** Opens section 4 on its verdict. When that section is pinned its own tab does the scrolling. */
const showVerdict = (event: MouseEvent) => {
  const tab = document.getElementById("see-tab-verdict");
  if (tab && window.matchMedia(PIN_QUERY).matches) {
    event.preventDefault();
    event.stopPropagation(); // or the smooth scroller would follow the link as well
  }
  tab?.click();
};

export function MockPanel({ state, send, jumpTo, reset }: MockDemo) {
  const score = useRef<HTMLDivElement>(null);
  const { blank, flagged } = counts(state);
  const isSubmitted = state.phase === "submitted";
  const isConfirming = state.phase === "confirm";
  const dismiss = () => send({ type: "close" }, isConfirming ? SUBMIT : CURRENT_SQUARE);
  const open = useCallback((n: number) => send({ type: "open", n }), [send]); // stable, so the squares skip the clock's renders
  const act = (type: "flag" | "confirm" | "toggleClock") => () => send({ type } satisfies MockAction);

  useGSAP(
    () => {
      if (isSubmitted && !prefersReducedMotion()) countLcd(score.current!, SCORE, 0);
    },
    { dependencies: [isSubmitted] },
  );

  return (
    <div role="group" aria-label="Example of a full mock" data-phase={state.phase} data-connection={state.connection} data-banner={state.isBannerOpen || undefined} className="mock-panel">
      <ConnectionBanner {...state} />
      <div inert={state.isSheetOpen || isConfirming} className="mock-body">
        <div className="mock-header">
          <div data-heading className="mock-swap">
            <p data-on={!isSubmitted || undefined} className="mock-heading">
              Question <Roll value={state.current} /> of {QUESTION_COUNT}
            </p>
            <div ref={score} data-on={isSubmitted || undefined} className="mock-score">
              <Lcd value={SCORE} />
              <span className="sr-only">
                {scoreOf(state)} of {QUESTION_COUNT} correct
              </span>
            </div>
          </div>
          <div className="mock-swap mock-swap-end">
            <div data-on={!isSubmitted || undefined}>
              <MockTimer timeLeft={state.timeLeft} isHidden={state.isClockHidden} isWarning={state.isToastOpen} onToggle={act("toggleClock")} onJump={() => jumpTo(WARNING_SECONDS)} />
            </div>
            <button type="button" data-on={isSubmitted || undefined} className="mock-link mock-reset" onClick={reset}>
              Reset demo <span aria-hidden="true">↺</span>
            </button>
          </div>
        </div>
        <QuestionGrid state={state} onOpen={open} onMove={(n) => send({ type: "goTo", n })} onFlag={act("flag")} />
        <div className="mock-swap mock-legends">
          <ul data-on={!isSubmitted || undefined} className="mock-legend">
            <li data-look="answered">Answered</li>
            <li data-look="flagged">Flagged</li>
            <li data-look="blank">Blank</li>
          </ul>
          <ul data-on={isSubmitted || undefined} className="mock-legend">
            <li data-look="correct">Correct</li>
            <li data-look="wrong">Wrong</li>
          </ul>
        </div>
        <div className="mock-swap mock-footers">
          <div data-on={!isSubmitted || undefined} className="mock-footer">
            <p className="mock-warning">
              <Alert />
              <span>
                <Roll value={blank} /> blank · <Roll value={flagged} /> flagged
              </span>
            </p>
            <div className="mock-jumps">
              <button type="button" disabled={blank === 0} className="mock-link" onClick={() => send({ type: "goToNext", kind: "blank" })}>
                Go to blank
              </button>
              <button type="button" disabled={flagged === 0} className="mock-link" onClick={() => send({ type: "goToNext", kind: "flagged" })}>
                Go to flagged
              </button>
            </div>
            <button type="button" data-submit className="pill mock-navy mock-submit" onClick={act("confirm")}>
              Submit
            </button>
          </div>
          <div data-on={isSubmitted || undefined} className="mock-footer">
            <p className="mock-done">Mock 2 done. Two in a row at 45+.</p>
            <a data-verdict href="#see-it-work" className="pill mock-verdict" onClick={showVerdict}>
              <span>
                See the verdict <span aria-hidden="true">↑</span>
              </span>
            </a>
          </div>
        </div>
      </div>
      <div data-open={state.isSheetOpen || isConfirming || undefined} data-dim={isConfirming || undefined} className="mock-scrim" onClick={dismiss} />
      <QuestionSheet
        square={state.squares[state.current - 1]}
        isOpen={state.isSheetOpen}
        onAnswer={(index) => send({ type: "answer", index })}
        onFlag={act("flag")}
        onTurn={(by) => send({ type: "turn", by })}
        onClose={dismiss}
      />
      <SubmitDialog
        counts={{ blank, flagged }}
        isOpen={isConfirming}
        onReview={() => send({ type: "goToNext", kind: "blank" }, CURRENT_SQUARE)}
        onSubmit={() => send({ type: "submit" }, VERDICT)}
        onClose={dismiss}
      />
      <p aria-hidden="true" data-open={state.isToastOpen || undefined} className="mock-toast">
        5 minutes left
      </p>
    </div>
  );
}
