import { formatPrice } from "@/data/products";
import type { ExamPageData } from "@/data/exams/types";
import { AddToCart } from "./AddToCart";

/** Block 10. */
export const PricePanel = ({ exam }: { exam: ExamPageData }) => (
  <section id="price" className="exam-block" aria-labelledby="price-title">
    <h2 id="price-title" className="exam-h2">
      Full access for this exam
      {!exam.price.confirmed && process.env.NODE_ENV !== "production" && <span className="exam-tag">PRICE TBC</span>}
    </h2>
    <div className="exam-card exam-price">
      <div>
        <p className="exam-price-amount">{formatPrice(exam.price.amount, exam.price.currency)}</p>
        <p className="exam-mono-note">one payment · 12 months · no renewal</p>
        <h3 className="exam-label">What paid adds</h3>
        <p className="exam-body">{exam.paidAdds}</p>
      </div>
      <div>
        <h3 className="exam-label">What stays free</h3>
        <p className="exam-body">Question 1, the 10-question check, points at risk and the study guide</p>
        <div className="exam-price-actions">
          <AddToCart slug={exam.slug} />
          <a href="/pricing" className="exam-link exam-strong-link">
            Compare free and paid →
          </a>
        </div>
      </div>
    </div>
    <p className="exam-after">14-day refund if you started fewer than two mocks.</p>
  </section>
);
