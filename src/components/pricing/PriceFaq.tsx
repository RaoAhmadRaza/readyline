"use client";

import { Accordion } from "@base-ui/react/accordion";
import { priceFaq } from "@/data/pricing";
import { ChevronIcon } from "./icons";

/** First item open. Closed answers stay in the HTML (hidden until found), so search and find-in-page see them. */
export function PriceFaq() {
  return (
    <Accordion.Root defaultValue={["q0"]} hiddenUntilFound className="pricing-faq-list">
      {priceFaq.map(({ q, a }, i) => (
        <Accordion.Item key={q} value={`q${i}`} className="pricing-faq-item">
          <Accordion.Header className="pricing-faq-head">
            <Accordion.Trigger className="pricing-faq-trigger">
              {q}
              <ChevronIcon className="pricing-chevron" />
            </Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Panel className="pricing-faq-panel">
            <p>{a}</p>
          </Accordion.Panel>
        </Accordion.Item>
      ))}
    </Accordion.Root>
  );
}
