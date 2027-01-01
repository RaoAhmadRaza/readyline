import { Fragment, useRef } from "react";
import type { Exam } from "@/data/exams";
import { isExamOpen } from "@/data/exams/open";
import { formatPrice, products } from "@/data/products";
import { addToCart, openCart, useCart } from "../cart/cartStore";
import { flyToCart } from "../cart/flyToCart";

const PROMISES = ["No account", "One payment", "14-day refund"];

/** Adds the chosen exam to the cart, or opens the cart when it is already there. Both labels share one cell, so the width holds. */
function BuyButton({ exam: { slug, name } }: { exam: Exam }) {
  const cover = useRef<HTMLSpanElement>(null);
  const isIn = useCart().has(slug);
  const product = products.find((one) => one.slug === slug)!;
  const offer = `Get the full exam · ${formatPrice(product.price, product.currency)}`;

  const onClick = async () => {
    if (isIn) return openCart();
    addToCart(slug);
    try {
      await flyToCart(cover.current!);
    } finally {
      openCart();
    }
  };

  return (
    <>
      <button
        type="button"
        data-in={isIn || undefined}
        aria-label={`${isIn ? "In cart · View cart" : offer}, ${name}`}
        className="pill final-cta final-buy"
        onClick={onClick}
      >
        <span className="final-labels">
          <span>{offer}</span>
          <span>In cart ✓ · View cart</span>
        </span>
      </button>
      {/* What flies to the cart. Invisible until then. */}
      <span ref={cover} aria-hidden="true" data-cover={product.cover} className="cart-thumb final-cover">
        <span>{product.cloud}</span>
      </span>
    </>
  );
}

export const CtaRow = ({ exam }: { exam: Exam }) => (
  <>
    <div className="final-ctas">
      <div data-rise className="final-cta-slot">
        <div data-magnetic="12">
          <a href={`/exams/${exam.slug}#q1`} aria-label={`Try question 1, ${exam.name}`} className="pill final-cta final-try">
            <span className="relative">
              Try question 1{" "}
              <span className="pill-arrow">→</span>
            </span>
          </a>
          <span aria-hidden="true" className="final-tip">
            {exam.name} · question 1
          </span>
        </div>
      </div>
      <div data-rise className="final-cta-slot">
        <div data-magnetic="12">
          {isExamOpen(exam.slug) ? <BuyButton exam={exam} /> : <p className="pill final-cta final-buy final-soon">Coming soon</p>}
        </div>
      </div>
    </div>
    <p data-trust className="final-trust">
      {PROMISES.map((promise, i) => (
        <Fragment key={promise}>
          {i > 0 && (
            <>
              {" "}
              <span data-dot>·</span>{" "}
            </>
          )}
          {promise}
        </Fragment>
      ))}
    </p>
  </>
);
