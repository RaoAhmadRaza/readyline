"use client";

import { Accordion } from "@base-ui/react/accordion";
import type { ExamFaq as Item } from "@/data/exams/types";

const Chevron = () => (
  <svg aria-hidden="true" viewBox="0 0 20 20" width="20" height="20" className="exam-faq-chevron">
    <path d="M5 8l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Block 11. Closed answers stay in the page (hidden until found), so browser search and crawlers see them. */
export function ExamFaq({ items }: { items: Item[] }) {
  return (
    <section id="faq" className="exam-block" aria-labelledby="faq-title">
      <h2 id="faq-title" className="exam-h2">
        Common questions
      </h2>
      <Accordion.Root defaultValue={[0]} hiddenUntilFound className="exam-card exam-faq">
        {items.map(({ q, a }, i) => (
          <Accordion.Item key={q} value={i} className="exam-faq-item">
            <Accordion.Header className="exam-faq-header">
              <Accordion.Trigger className="exam-faq-trigger">
                {q}
                <Chevron />
              </Accordion.Trigger>
            </Accordion.Header>
            <Accordion.Panel className="exam-faq-panel">
              <p>{a}</p>
            </Accordion.Panel>
          </Accordion.Item>
        ))}
      </Accordion.Root>
    </section>
  );
}
