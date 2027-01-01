import "@/components/hero/hero.css"; // the site nav's styles
import "@/components/hero/responsive.css";
import "@/components/final/final.css"; // the footer's frame and colours live here, not in footer.css
import "./exam.css";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { SavedToast } from "@/components/check/SavedToast";
import { Footer } from "@/components/final/Footer";
import { Nav } from "@/components/hero/Nav";
import { KeysPopover } from "@/components/question/KeysPopover";
import { SITE_URL } from "@/data/exams/pages";
import type { ExamPageData } from "@/data/exams/types";
import { About, CheckSteps, Facts, Guide, Method, Ready, Retired, Weights } from "./blocks";
import { BottomBar } from "./BottomBar";
import { ContinueBanner } from "./ContinueBanner";
import { StateSync } from "./StateSync";
import { stateScript, toScriptJson, type ExamDeviceState } from "./deviceState";
import { ExamFaq } from "./ExamFaq";
import { InlineScript } from "./InlineScript";
import { examMono } from "./fonts";
import { examJsonLd } from "./jsonLd";
import { NoJsQuestion } from "./NoJsQuestion";
import { PricePanel } from "./PricePanel";
import { QuestionOne } from "./QuestionOne";
import { TopBand } from "./TopBand";

type Props = {
  exam: ExamPageData;
  /** Set on the answer page a no-JavaScript form post lands on. */
  answered?: NonNullable<ExamDeviceState["q1"]>;
};

/** Screen 2. Static HTML; the only device-specific parts are switched by data-rl-state before first paint. */
export function ExamPage({ exam, answered }: Props) {
  return (
    // The first script sets data-rl-state here before anything below is parsed, so React must not reset it.
    <div className={`exam ${examMono.variable}`} data-rl-state="none" suppressHydrationWarning>
      <InlineScript code={stateScript(exam.slug)} />
      <Nav startHref={`/exams/${exam.slug}/check`} />
      <main>
        <Retired exam={exam} />
        <TopBand exam={exam} />
        <section id="question-1" className="exam-q1" aria-labelledby="question-1-title">
          {/* The landing's hero and final CTA link to #q1. */}
          <span id="q1" aria-hidden="true" />
          <div className="exam-q1-col">
            {!answered && <ContinueBanner slug={exam.slug} />}
            <div className="exam-q1-card">
              <h2 id="question-1-title" tabIndex={-1} className="exam-q1-tab">
                Question 1 · Free
                <span aria-hidden="true" className="exam-sticker">
                  no sign-up
                </span>
              </h2>
              {!answered && (
                <noscript>
                  <style>{".exam-q1-live,.exam-q1-keys{display:none}"}</style>
                  <NoJsQuestion slug={exam.slug} question={exam.question1} />
                </noscript>
              )}
              <div className="exam-q1-live">
                <QuestionOne slug={exam.slug} question={exam.question1} answered={answered} />
              </div>
            </div>
            {answered && (
              <a href={`/exams/${exam.slug}#question-1`} className="exam-link exam-strong-link exam-again">
                Answer again
              </a>
            )}
            <div className="exam-q1-keys">
              <KeysPopover />
            </div>
          </div>
        </section>
        <CheckSteps exam={exam} />
        <Facts exam={exam} />
        <Weights exam={exam} />
        <Ready exam={exam} />
        <Guide exam={exam} />
        <Method exam={exam} />
        <PricePanel exam={exam} />
        <ExamFaq items={exam.faq} />
        <About exam={exam} />
      </main>
      <div data-exam-footer-sentinel aria-hidden="true" />
      <Footer />
      <BottomBar slug={exam.slug} />
      <StateSync slug={exam.slug} />
      <CartDrawer />
      <SavedToast />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toScriptJson(examJsonLd(exam, SITE_URL)) }} />
    </div>
  );
}
