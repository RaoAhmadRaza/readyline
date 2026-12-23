import "./section.css";
import Link from "next/link";
import { CloudShape } from "@/components/hero/Clouds";
import { SITE_URL } from "@/data/examCards";
import { ContentsNav, ContentsSheet } from "./Contents";
import { TargetIcon } from "./icons";
import type { SectionPage } from "./load";
import { SectionBody } from "./mdx";
import { applyRisk, riskFor } from "./risk";
import { RiskSync } from "./RiskSync";
import { SectionClient } from "./SectionClient";
import { SectionEnd } from "./SectionEnd";

/** Faint, still clouds in the top band only: the reading area below has none. */
const CLOUDS = [
  { left: "70%", top: "52px", width: "8%" },
  { left: "84%", top: "18px", width: "10%", flip: true },
  { left: "92%", top: "84px", width: "9%" },
];

/** No accounts yet, so every visitor gets the guest's practice panel. */
const IS_SIGNED_IN = false;

/** Safe inside a <script> tag: "<" can never close it. */
const toScriptJson = (value: unknown) => JSON.stringify(value).replace(/</g, "\\u003c");

/** Inside the band, after the strips: picks this device's strip (or none) before the band is painted. */
const riskScript = ({ exam, section, sectionOf }: SectionPage) =>
  `(function(r){var n=null;try{n=(${riskFor})(localStorage.getItem(${toScriptJson(`rl:check:${exam.slug}`)}),` +
  `${toScriptJson(exam.slug)},${toScriptJson(section.section)},${toScriptJson(sectionOf)},${section.approxQuestions})}catch(e){}` +
  `try{(${applyRisk})(r,n)}catch(e){}})(document.currentScript.parentElement)`;

function jsonLd({ exam, section }: SectionPage) {
  const base = `/exams/${exam.slug}`;
  const url = new URL(`${base}/guide/${section.section}`, SITE_URL).href;
  const crumbs = [
    ["Exams", "/exams"],
    [exam.name, base],
    ["Study guide", `${base}/guide`],
    [section.title, `${base}/guide/${section.section}`],
  ];
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: crumbs.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: new URL(path, SITE_URL).href })),
      },
      {
        "@type": "Article",
        headline: `${section.title}: ${exam.name} study guide`,
        description: section.summary,
        author: { "@type": "Organization", name: "Readyline", url: SITE_URL },
        publisher: { "@type": "Organization", name: "Readyline", url: SITE_URL },
        ...(section.lastChecked && { dateModified: section.lastChecked }),
        about: { "@type": "Thing", name: `${exam.name} certification exam` },
        mainEntityOfPage: url,
        url,
      },
    ],
  };
}

export function GuideSection({ page }: { page: SectionPage }) {
  const { exam, section, place, facts, sectionOf } = page;
  const base = `/exams/${exam.slug}`;
  const topics = section.topics.map(({ id, title, check }) => ({ id, title, check }));

  return (
    <SectionClient exam={exam.slug} topics={topics}>
      <main className="gs-page">
        {/* data-rl-risk is set before paint by the script at the end of this block. */}
        <div className="gs-band" data-gs-band="" data-rl-risk="none" suppressHydrationWarning>
          <div className="gs-clouds" aria-hidden="true">
            {CLOUDS.map((cloud) => (
              <CloudShape key={cloud.left} {...cloud} />
            ))}
          </div>
          <div className="gs-band-inner">
            <nav aria-label="Breadcrumb" className="gs-crumbs">
              <ol>
                <li>
                  <Link href="/exams">Exams</Link>
                </li>
                <li>
                  <Link href={base}>{exam.name}</Link>
                </li>
                <li>
                  <Link href={`${base}/guide`}>Study guide</Link>
                </li>
                <li aria-current="page">{section.title}</li>
              </ol>
            </nav>
            <p className="gs-eyebrow">
              Section {place.number} of {place.total}
            </p>
            <h1 className="gs-h1">{section.title}</h1>
            <p className="gs-facts">{facts}</p>
            <div className="gs-sheet-slot">
              <ContentsSheet />
            </div>
            {/* No result on this device: neither strip shows, and no space is kept. */}
            <div className="gs-strip" data-variant="some">
              <TargetIcon className="gs-strip-icon" />
              <p>
                ≈{" "}
                <span data-gs="risk-n" suppressHydrationWarning>
                  0
                </span>{" "}
                marks at risk in your check. Start with the first topic.
              </p>
            </div>
            <div className="gs-strip" data-variant="zero">
              <TargetIcon className="gs-strip-icon" />
              <p>No marks at risk in your check here. Read it to keep it that way.</p>
            </div>
          </div>
          <script dangerouslySetInnerHTML={{ __html: riskScript(page) }} />
        </div>

        <div className="gs-body">
          <div className="gs-aside">
            <ContentsNav />
          </div>
          <div className="gs-read">
            <SectionBody body={section.body} />
            <SectionEnd section={section.section} title={section.title} previous={place.previous} next={place.next} lastChecked={section.lastChecked} isSignedIn={IS_SIGNED_IN} />
          </div>
        </div>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toScriptJson(jsonLd(page)) }} />
      </main>
      <RiskSync exam={exam.slug} section={section.section} sectionOf={sectionOf} questions={section.approxQuestions} />
    </SectionClient>
  );
}
