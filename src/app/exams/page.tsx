import "@/components/hero/fan.css";
import "@/components/shop/covers.css";
import "@/components/exams/exams.css";
import type { Metadata } from "next";
import { InlineScript } from "@/components/exam/InlineScript";
import { BarsGrow } from "@/components/exams/BarsGrow";
import { ExamCardView } from "@/components/exams/ExamCardView";
import { ExamsVoteCard } from "@/components/exams/ExamsVoteCard";
import { cardOrder, itemListJsonLd } from "@/components/exams/logic";
import { progressScript } from "@/components/exams/progressScript";
import { CloudShape } from "@/components/hero/Clouds";
import { monoBold } from "@/components/reading/font";
import { SiteShell } from "@/components/site-shell/SiteShell";
import { EXAMS_SEO, examCards, SITE_URL } from "@/data/examCards";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: EXAMS_SEO.title,
  description: EXAMS_SEO.description,
  alternates: { canonical: "/exams" },
  openGraph: { title: EXAMS_SEO.titleShort, description: EXAMS_SEO.description, url: "/exams" },
};

/** Five faint, still clouds. App pages don't drift. Pixel offsets, so they stay put while the page's height settles. */
const CLOUDS = [
  { left: "4%", top: "40px", width: "12%" },
  { left: "83%", top: "80px", width: "10%", flip: true },
  { left: "2%", top: "225px", width: "8%" },
  { left: "90%", top: "640px", width: "8%", flip: true },
  { left: "72%", top: "1260px", width: "9%" },
];

/** Safe inside a <script> tag: "<" can never close it. */
const toScriptJson = (value: unknown) => JSON.stringify(value).replace(/</g, "\\u003c");

export default function ExamsPage() {
  const cards = cardOrder(examCards);
  return (
    <SiteShell>
      <main className={`exams-page ${monoBold.variable}`}>
        <div className="exams-clouds" aria-hidden="true">
          {CLOUDS.map((cloud) => (
            <CloudShape key={cloud.left + cloud.top} {...cloud} />
          ))}
        </div>
        <div className="exams-col">
          <header className="exams-head">
            <p className="exams-eyebrow">Exams</p>
            <h1 className="exams-title">Pick your exam.</h1>
            <p className="exams-sub">Start with a free question. No account.</p>
          </header>

          <div id="exam-cards" className="exams-grid">
            {cards.map((card) => (
              <ExamCardView key={card.slug} card={card} />
            ))}
          </div>
          <InlineScript code={progressScript} />
          <BarsGrow target="exam-cards" />

          <ExamsVoteCard />
          <p className="exams-notice">Independent. Not affiliated with Salesforce.</p>
        </div>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toScriptJson(itemListJsonLd(cards, SITE_URL)) }} />
      </main>
    </SiteShell>
  );
}
