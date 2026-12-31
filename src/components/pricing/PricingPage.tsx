import "@/components/hero/hero.css"; // the cart's Checkout button
import "./pricing.css";
import Link from "next/link";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { CloudShape } from "@/components/hero/Clouds";
import { monoBold } from "@/components/reading/font";
import { features, keyLines, plans, priceFaq, PRICE_CONFIRMED, type PlanId } from "@/data/pricing";
import { formatPrice, products } from "@/data/products";
import { FreeAction } from "./FreeAction";
import { FullControls } from "./FullControls";
import { ReceiptIcon, ShieldReturnIcon } from "./icons";
import { onePrice } from "./logic";
import { PriceFaq } from "./PriceFaq";
import { Value } from "./Value";

const { price, currency } = onePrice(products);
const SHOW_TBC = !PRICE_CONFIRMED && process.env.NODE_ENV !== "production";
if (!PRICE_CONFIRMED) {
  console.warn(`[pricing] The price ${formatPrice(price, currency)} is not confirmed (PRICE_CONFIRMED in src/data/pricing.ts). Confirm it before launch.`);
}

/** Four faint, still clouds in the top band. */
const CLOUDS = [
  { left: "3%", top: "70px", width: "8%" },
  { left: "17%", top: "8px", width: "6%" },
  { left: "84%", top: "40px", width: "9%", flip: true },
  { left: "90%", top: "140px", width: "6%", flip: true },
];

/** Safe inside a <script> tag: "<" can never close it. */
const toScriptJson = (value: unknown) => JSON.stringify(value).replace(/</g, "\\u003c");

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: priceFaq.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
};

const COLUMN: Record<PlanId, string> = { guest: "Guest", free: "Free", full: "Full" };

function Action({ plan }: { plan: PlanId }) {
  if (plan === "full") return <FullControls />;
  if (plan === "free") return <FreeAction />;
  return (
    <div className="pricing-action">
      {/* No record of the last exam viewed survives a page load yet, so this goes to the list. */}
      <Link href="/exams" className="pricing-button pricing-button-outline">
        Try question 1
      </Link>
    </div>
  );
}

function PlanCard({ plan }: { plan: (typeof plans)[number] }) {
  const isFull = plan.id === "full";
  const id = `plan-${plan.id}`;
  return (
    <article aria-labelledby={id} className="pricing-card" data-plan={plan.id}>
      <header className="pricing-head">
        <h2 id={id} className="pricing-name">
          {plan.name}
        </h2>
        <p className="pricing-price">
          {isFull ? formatPrice(price, currency) : "$0"}
          {isFull && <span className="pricing-once">once</span>}
          {isFull && SHOW_TBC && <span className="pricing-tbc">Price TBC</span>}
        </p>
        <p className="pricing-note">{plan.note}</p>
      </header>
      <dl className="pricing-dl">
        {features.map((feature) => (
          <div key={feature.label} className="pricing-row">
            <dt>{feature.label}</dt>
            <dd>
              <Value value={feature[plan.id]} isStrong={isFull} />
            </dd>
          </div>
        ))}
      </dl>
      <ul className="pricing-keys">
        {keyLines[plan.id].map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <Action plan={plan.id} />
    </article>
  );
}

export function PricingPage() {
  return (
    <main className={`pricing-page ${monoBold.variable}`}>
      <div className="pricing-clouds" aria-hidden="true">
        {CLOUDS.map((cloud) => (
          <CloudShape key={cloud.left + cloud.top} {...cloud} />
        ))}
      </div>
      <div className="pricing-col">
        <header className="pricing-top">
          <p className="pricing-eyebrow">Pricing</p>
          <h1 className="pricing-title">One payment. Twelve months. No renewal.</h1>
          <p className="pricing-sub">Start free. Pay only when you want the full mocks and the ready verdict.</p>
        </header>

        <div className="pricing-cards">
          {plans.map((plan) => (
            <PlanCard key={plan.id} plan={plan} />
          ))}
        </div>

        <section className="pricing-compare" aria-labelledby="pricing-compare">
          <h2 id="pricing-compare">Compare all</h2>
          <div className="pricing-table-wrap">
            <table className="pricing-table">
              <caption>What each option includes</caption>
              <thead>
                <tr>
                  <th scope="col">
                    <span className="sr-only">Feature</span>
                  </th>
                  {plans.map((plan) => (
                    <th key={plan.id} scope="col">
                      {COLUMN[plan.id]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {features.map((feature) => (
                  <tr key={feature.label}>
                    <th scope="row">{feature.label}</th>
                    {plans.map((plan) => (
                      <td key={plan.id}>
                        <Value value={feature[plan.id]} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="pricing-refund" aria-labelledby="pricing-refund">
          <ShieldReturnIcon className="pricing-refund-icon" />
          <div>
            <h2 id="pricing-refund">Refund rule</h2>
            <p>Full refund within 14 days if you started fewer than two mocks. Ask from your account or email us.</p>
            <Link href="/refunds" className="pricing-link">
              Refund details <span aria-hidden="true">→</span>
            </Link>
          </div>
        </section>

        <div className="pricing-employer">
          <ReceiptIcon className="pricing-employer-icon" />
          <p>Your employer paying? The receipt shows our company details and your exam. Team plans come later.</p>
        </div>

        <section className="pricing-faq" aria-labelledby="pricing-faq">
          <h2 id="pricing-faq">Questions about price</h2>
          <PriceFaq />
        </section>

        <p className="pricing-notice">Independent. Not affiliated with Salesforce. Exam fees are paid to Salesforce, not to us.</p>
      </div>
      <CartDrawer />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toScriptJson(faqJsonLd) }} />
    </main>
  );
}
