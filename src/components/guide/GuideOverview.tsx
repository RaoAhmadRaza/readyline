import "./guide.css";
import Link from "next/link";
import { CloudShape } from "@/components/hero/Clouds";
import { monoBold } from "@/components/reading/font";
import { SITE_URL } from "@/data/examCards";
import { GuideSync } from "./GuideSync";
import { BookIcon, CompassIcon, LinkIcon, TargetIcon } from "./icons";
import type { Guide } from "./load";
import { applyGuide, guideView } from "./personalise";
import { SectionCard } from "./SectionCard";

/** Four faint, still clouds in the top band. Pixel offsets, so they stay put while the page's height settles. */
const CLOUDS = [
  { left: "-2%", top: "24px", width: "9%" },
  { left: "67%", top: "16px", width: "8%", flip: true },
  { left: "88%", top: "48px", width: "11%", flip: true },
  { left: "-1%", top: "150px", width: "7%" },
];

/** Safe inside a <script> tag: "<" can never close it. */
const toScriptJson = (value: unknown) => JSON.stringify(value).replace(/</g, "\\u003c");

/** First child of the page: reads this device's result and marks the page before anything below is painted. */
const headScript = ({ exam, sectionOf, sizes }: Guide) =>
  `(function(r){var v=null;try{v=(${guideView})(localStorage.getItem(${toScriptJson(`rl:check:${exam.slug}`)}),` +
  `${toScriptJson(exam.slug)},${toScriptJson(sectionOf)},${toScriptJson(sizes)})}catch(e){}` +
  `window.__RL_GUIDE__=v;r.setAttribute("data-rl-guide",v&&v.top?"result":"none")})(document.currentScript.parentElement)`;

/** Right after a block: writes the view into it. */
const fillScript = `(function(e){try{(${applyGuide})(e,window.__RL_GUIDE__)}catch(x){}})(document.currentScript.previousElementSibling)`;

function breadcrumbJsonLd(exam: Guide["exam"]) {
  const items = [
    ["Exams", "/exams"],
    [exam.name, `/exams/${exam.slug}`],
    ["Study guide", `/exams/${exam.slug}/guide`],
  ];
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: new URL(path, SITE_URL).href })),
  };
}

export function GuideOverview({ guide }: { guide: Guide }) {
  const { exam, sections, sizes } = guide;
  const base = `/exams/${exam.slug}/guide/`;
  const first = sizes[0];

  return (
    <main data-guide-root className={`guide-page ${monoBold.variable}`} suppressHydrationWarning>
      <script dangerouslySetInnerHTML={{ __html: headScript(guide) }} />
      <div className="guide-clouds" aria-hidden="true">
        {CLOUDS.map((cloud) => (
          <CloudShape key={cloud.left + cloud.top} {...cloud} />
        ))}
      </div>

      <div className="guide-col">
        <nav aria-label="Breadcrumb" className="guide-crumbs">
          <ol>
            <li>
              <Link href="/exams">Exams</Link>
            </li>
            <li>
              <Link href={`/exams/${exam.slug}`}>{exam.name}</Link>
            </li>
            <li aria-current="page">Study guide</li>
          </ol>
        </nav>
        <p className="guide-eyebrow">Study guide · Free</p>
        <h1 className="guide-title">{exam.name} study guide</h1>
        <p className="guide-sub">One page per exam section, written from the official documentation. Each topic ends with a quick check.</p>
        <p className="guide-meta">{guide.meta}</p>

        {/* Both strips are always in the page, in the same grid cell: the taller sets the height, so swapping never moves anything. */}
        <div className="guide-strips">
          <div className="guide-strip" data-variant="none">
            <CompassIcon className="guide-strip-icon" />
            <p>Not sure where to start? The 10-question check ranks the sections for you.</p>
            <Link href={`/exams/${exam.slug}/check`} className="guide-pill guide-pill-outline">
              Take the check
            </Link>
          </div>
          {first && (
            <div className="guide-strip" data-variant="result">
              <CompassIcon className="guide-strip-icon" />
              <p>
                From your check: start with{" "}
                <strong data-g="top-name" suppressHydrationWarning>
                  {first.name}
                </strong>{" "}
                (≈{" "}
                <span data-g="top-n" suppressHydrationWarning>
                  0
                </span>{" "}
                marks at risk).
              </p>
              {/* A plain link: the pre-paint script points it at this device's top section, which next/link wouldn't follow. */}
              <a data-g="top-link" data-base={base} href={base + first.slug} className="guide-pill guide-pill-mint" suppressHydrationWarning>
                Open it <span className="guide-arrow" aria-hidden="true">→</span>
              </a>
            </div>
          )}
        </div>
        <script dangerouslySetInnerHTML={{ __html: fillScript }} />

        <div className="guide-grid">
          {sections.map((section) => (
            <SectionCard key={section.section} exam={exam.slug} section={section} />
          ))}
        </div>
        <script dangerouslySetInnerHTML={{ __html: fillScript }} />
        <GuideSync exam={exam.slug} sectionOf={guide.sectionOf} sizes={sizes} />

        <section className="guide-how" aria-labelledby="guide-how">
          <h2 id="guide-how">How to use the guide</h2>
          <ul>
            <li>
              <span className="guide-how-icon">
                <BookIcon />
              </span>
              Read a topic, then try its quick check.
            </li>
            <li>
              <span className="guide-how-icon">
                <LinkIcon />
              </span>
              Missed a practice question? Its explanation links to the exact topic.
            </li>
            <li>
              <span className="guide-how-icon">
                <TargetIcon />
              </span>
              <span>
                Want drills and reviews? They’re <Link href="/pricing#accounts">in a free account</Link>.
              </span>
            </li>
          </ul>
        </section>

        <p className="guide-notice">
          Written by Readyline from Salesforce’s public documentation. Independent, not affiliated with Salesforce.{" "}
          <Link href="/method">Our method →</Link>
        </p>
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toScriptJson(breadcrumbJsonLd(exam)) }} />
    </main>
  );
}
