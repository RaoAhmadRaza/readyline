"use client";

import { useEffect, useMemo, useState } from "react";
import type { ExamPageData } from "@/data/exams/types";
import type { PracticeChoice, PracticeMode, PracticeSize } from "./types";
import "./practice-start.css";

type PracticeStartProps = {
  exam: ExamPageData;
  initialSection?: string;
  initialTopic?: string;
  sampleLearner: boolean;
};

const STORAGE_PREFIX = "rl:practice-choices:";

const TOPICS: Record<string, string[]> = {
  "application-development": ["Controllers", "ISML", "SFRA"],
  "data-management": ["Catalogs", "Products", "Content"],
  "work-with-a-b2c-site": ["Storefront", "Search", "Checkout"],
  setup: ["Cartridge paths", "Code versions", "Sandboxes"],
};

const SECTION_STRENGTH: Record<string, number> = {
  "application-development": 81,
  "data-management": 71,
  "work-with-a-b2c-site": 86,
  setup: 57,
};

const NEW_QUESTIONS: Record<string, number> = {
  "application-development": 18,
  "data-management": 11,
  "work-with-a-b2c-site": 9,
  setup: 9,
};

const sectionSlug = (name: string) =>
  name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

function defaultChoice(): PracticeChoice {
  return { section: "all", topic: null, size: 10, mode: "practice" };
}

export function PracticeStart({ exam, initialSection, initialTopic, sampleLearner }: PracticeStartProps) {
  const [choice, setChoice] = useState<PracticeChoice>(defaultChoice);
  const [isReady, setIsReady] = useState(false);
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    const update = () => setIsOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    const key = `${STORAGE_PREFIX}${exam.slug}`;
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? "null") as Partial<PracticeChoice> | null;
      const section = initialSection ?? saved?.section ?? "all";
      setChoice({
        section,
        topic: initialTopic ?? saved?.topic ?? null,
        size: saved?.size === 20 || saved?.size === 30 ? saved.size : 10,
        mode: saved?.mode === "exam" ? "exam" : "practice",
      });
    } catch {
      setChoice({ ...defaultChoice(), section: initialSection ?? "all", topic: initialTopic ?? null });
    }
    setIsReady(true);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, [exam.slug, initialSection, initialTopic]);

  useEffect(() => {
    if (!isReady) return;
    try {
      localStorage.setItem(`${STORAGE_PREFIX}${exam.slug}`, JSON.stringify(choice));
    } catch {
      // Practice still works; the choice simply won't survive this visit.
    }
  }, [choice, exam.slug, isReady]);

  const sections = useMemo(
    () =>
      [...exam.sections].sort((a, b) => {
        const aAtRisk = a.approx * (1 - SECTION_STRENGTH[sectionSlug(a.name)] / 100);
        const bAtRisk = b.approx * (1 - SECTION_STRENGTH[sectionSlug(b.name)] / 100);
        return bAtRisk - aAtRisk;
      }),
    [exam.sections],
  );

  const selectedSection =
    choice.section === "all" ? null : sections.find((section) => sectionSlug(section.name) === choice.section) ?? null;
  const selectedName = selectedSection?.name ?? "All sections";
  const available = selectedSection ? NEW_QUESTIONS[choice.section] ?? 0 : 30;
  const sizeIsUnavailable = (size: PracticeSize) => size > 10 && size > available;
  const startLabel = `Start ${choice.size} ${selectedName === "All sections" ? "mixed" : selectedName} questions`;
  const sectionDescription = choice.topic ? `${selectedName} · ${choice.topic}` : selectedName;
  const startHref = `/exams/${exam.slug}/practice/new?section=${encodeURIComponent(choice.section)}&size=${choice.size}&mode=${choice.mode}${choice.topic ? `&topic=${encodeURIComponent(choice.topic)}` : ""}`;

  return (
    <main className="practice-start">
      <div className="practice-start-shell">
        <header className="practice-start-heading">
          <p className="practice-start-eyebrow">PRACTICE</p>
          <h1>What do you want to practise?</h1>
        </header>

        {sampleLearner && (
          <section className="practice-start-card practice-start-continue" aria-labelledby="continue-title">
            <div>
              <p className="practice-start-card-label">CONTINUE</p>
              <h2 id="continue-title">Setup · question 7 of 20</h2>
            </div>
            <div className="practice-start-card-actions">
              <a className="practice-start-primary" href={`/exams/${exam.slug}/practice/sample-set`}>Continue</a>
              <button type="button" className="practice-start-text" onClick={() => setChoice((current) => ({ ...current, section: "setup" }))}>
                Start a new one
              </button>
            </div>
          </section>
        )}

        {sampleLearner && (
          <section className="practice-start-card practice-start-reviews" aria-labelledby="reviews-title">
            <div>
              <h2 id="reviews-title">6 reviews due today</h2>
              <p>About 9 minutes.</p>
            </div>
            <a className="practice-start-secondary" href={`/exams/${exam.slug}/reviews`}>Start reviews</a>
          </section>
        )}

        <div className="practice-start-grid">
          <section className="practice-start-sections" aria-labelledby="sections-title">
            <h2 id="sections-title">Pick a section</h2>
            <button
              type="button"
              className={`practice-start-section ${choice.section === "all" ? "is-selected" : ""}`}
              aria-pressed={choice.section === "all"}
              onClick={() => setChoice((current) => ({ ...current, section: "all", topic: null }))}
            >
              <span>
                <strong>All sections, mixed like the exam</strong>
                <small>Follow the exam weights</small>
              </span>
              <span className="practice-start-radio" aria-hidden="true" />
            </button>

            {sections.map((section) => {
              const slug = sectionSlug(section.name);
              const strength = SECTION_STRENGTH[slug] ?? 0;
              const weak = strength < 60;
              const selected = choice.section === slug;
              const topics = TOPICS[slug] ?? [];
              return (
                <details className={`practice-start-section ${selected ? "is-selected" : ""}`} key={section.name} open={selected || undefined}>
                  <summary
                    onClick={(event) => {
                      event.preventDefault();
                      setChoice((current) => ({ ...current, section: selected ? "all" : slug, topic: null }));
                    }}
                    aria-current={selected ? "true" : undefined}
                  >
                    <span className="practice-start-section-copy">
                      <strong>{section.name}</strong>
                      <span>{section.weight}% of the exam</span>
                    </span>
                    <span className="practice-start-strength">
                      <span className="practice-start-strength-track" aria-hidden="true">
                        <span style={{ width: `${strength}%` }} />
                        <i style={{ left: "60%" }} />
                      </span>
                      <span>
                        {sampleLearner ? `${strength}%` : "Not measured yet"}
                        {weak && sampleLearner && <b>Weak</b>}
                      </span>
                    </span>
                    <span className="practice-start-radio" aria-hidden="true" />
                  </summary>
                  {selected && (
                    <div className="practice-start-topics">
                      <p>{NEW_QUESTIONS[slug] ?? 0} new of 22</p>
                      {topics.map((topic) => (
                        <button
                          type="button"
                          key={topic}
                          className={choice.topic === topic ? "is-selected" : ""}
                          aria-pressed={choice.topic === topic}
                          onClick={() => setChoice((current) => ({ ...current, topic }))}
                        >
                          {topic}
                        </button>
                      ))}
                    </div>
                  )}
                </details>
              );
            })}
          </section>

          <aside className="practice-start-options" aria-labelledby="options-title">
            <h2 id="options-title">Set your practice</h2>
            <fieldset>
              <legend>How many?</legend>
              <div className="practice-start-sizes">
                {([10, 20, 30] as PracticeSize[]).map((size) => (
                  <button
                    type="button"
                    key={size}
                    className={choice.size === size ? "is-selected" : ""}
                    aria-pressed={choice.size === size}
                    aria-disabled={sizeIsUnavailable(size) || undefined}
                    onClick={() => !sizeIsUnavailable(size) && setChoice((current) => ({ ...current, size }))}
                  >
                    {size}
                  </button>
                ))}
              </div>
              {choice.size > available && <p className="practice-start-limit">Only {available} new questions left. The rest will be ones you've seen.</p>}
            </fieldset>

            <fieldset>
              <legend>How?</legend>
              {(["practice", "exam"] as PracticeMode[]).map((mode) => (
                <label className={`practice-start-mode ${choice.mode === mode ? "is-selected" : ""}`} key={mode}>
                  <input
                    type="radio"
                    name="practice-mode"
                    value={mode}
                    checked={choice.mode === mode}
                    onChange={() => setChoice((current) => ({ ...current, mode }))}
                  />
                  <span>
                    <strong>{mode === "practice" ? "Practice" : "Exam style"}</strong>
                    <small>{mode === "practice" ? "See why after each answer" : "See everything at the end"}</small>
                  </span>
                </label>
              ))}
            </fieldset>

            {!sampleLearner && (
              <p className="practice-start-free">
                4 of 10 free questions left today. <a href="/pricing">All practice questions come with full access.</a>
              </p>
            )}

            <a
              className={`practice-start-primary practice-start-start ${!isOnline ? "is-disabled" : ""}`}
              aria-disabled={!isOnline || undefined}
              aria-describedby={!isOnline ? "practice-start-offline" : undefined}
              href={isOnline ? startHref : undefined}
            >
              {startLabel}
            </a>
            {!isOnline && <p id="practice-start-offline" role="status">Connect to start a new set.</p>}
            <p className="practice-start-choice" aria-live="polite">{sectionDescription} · {choice.mode === "practice" ? "instant feedback" : "exam style"}</p>
          </aside>
        </div>
      </div>
    </main>
  );
}
