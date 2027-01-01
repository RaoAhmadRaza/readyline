"use client";

import Link from "next/link";
import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { CartIcon } from "@/components/cart/CartIcon";
import { addToCart, openCart, useCart } from "@/components/cart/cartStore";
import { exams } from "@/data/exams";
import { isExamOpen } from "@/data/exams/open";
import { products } from "@/data/products";
import { selectExam, useSelectedExam } from "@/lib/examStore";
import { cartLabel, formatDay, pickerDefault } from "./logic";
import { useAccess } from "./useAccess";

const SOLD = products.map(({ slug }) => slug);

/** The nav's cart badge, when the page has one: the same 200 ms bump as the exam page. */
function bumpBadge() {
  const badge = document.querySelector<HTMLElement>("[data-cart-button] .cart-badge");
  if (!badge) return;
  badge.removeAttribute("data-pricing-bump");
  void badge.offsetWidth; // restart the animation
  badge.setAttribute("data-pricing-bump", "");
}

/**
 * The Full access card's picker row and button row (two cells of the card's subgrid). The picker drives the cart;
 * the button reads the cart and the learner's access after hydration, in a slot of fixed height, so nothing moves.
 */
export function FullControls() {
  const chosen = useSelectedExam();
  const slug = pickerDefault(chosen.slug, SOLD);
  const product = products.find((item) => item.slug === slug)!;
  const { has } = useCart();
  const isInCart = has(slug);
  const accessUntil = useAccess()[slug];

  const choose = (value: unknown) => {
    const exam = exams.find((item) => item.slug === value);
    if (exam) selectExam(exam);
  };

  return (
    <>
      <div className="pricing-picker">
        <p id="pricing-picker-label" className="pricing-picker-label">
          Choose your exam
        </p>
        <RadioGroup aria-labelledby="pricing-picker-label" value={slug} onValueChange={choose} className="pricing-radios">
          {products.map((item) => (
            <Radio.Root key={item.slug} value={item.slug} className="pricing-radio">
              <span className="pricing-radio-dot" aria-hidden="true" />
              <span className="pricing-radio-text">
                <span className="pricing-radio-cloud">{item.cloud}</span>
                <span className="pricing-radio-name">{item.name}</span>
              </span>
            </Radio.Root>
          ))}
        </RadioGroup>
      </div>

      <div className="pricing-action">
        {accessUntil ? (
          <div className="pricing-owned">
            <span>
              <span className="pricing-owned-long">You have access</span>
              <span className="pricing-owned-short">Access</span> until {formatDay(accessUntil)}
            </span>
            <Link href="/home">Go to {product.name}</Link>
          </div>
        ) : !isExamOpen(slug) ? (
          <p className="pricing-signed-in">Coming soon</p>
        ) : (
          <button
            type="button"
            className="pricing-button pricing-button-mint"
            data-in-cart={isInCart || undefined}
            aria-label={cartLabel(product.name, product.price, isInCart)}
            onClick={() => {
              if (isInCart) return openCart();
              addToCart(slug);
              bumpBadge();
            }}
          >
            <span className="pricing-button-add" aria-hidden="true">
              <CartIcon className="pricing-cart-icon" />
              Add to cart
            </span>
            <span className="pricing-button-in" aria-hidden="true">
              In your cart ✓
            </span>
          </button>
        )}
      </div>
    </>
  );
}
