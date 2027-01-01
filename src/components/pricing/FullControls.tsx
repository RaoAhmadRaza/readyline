"use client";

import Link from "next/link";
import { Checkbox } from "@base-ui/react/checkbox";
import { CartIcon } from "@/components/cart/CartIcon";
import { addToCart, openCart, removeFromCart, useCart } from "@/components/cart/cartStore";
import { CheckIcon } from "@/components/contact/icons";
import { isExamOpen } from "@/data/exams/open";
import { formatPrice, products, type Product } from "@/data/products";
import { formatDay } from "./logic";
import { useAccess } from "./useAccess";

/** The nav's cart badge, when the page has one: the same 200 ms bump as the exam page. */
function bumpBadge() {
  const badge = document.querySelector<HTMLElement>("[data-cart-button] .cart-badge");
  if (!badge) return;
  badge.removeAttribute("data-pricing-bump");
  void badge.offsetWidth; // restart the animation
  badge.setAttribute("data-pricing-bump", "");
}

/** One exam: its own price and its own place in the cart. An exam that is owned or not open can't be ticked. */
function ExamRow({ product: { slug, cloud, name, price, currency }, until }: { product: Product; until: string | undefined }) {
  const isIn = useCart().has(slug);
  const words = (
    <span className="pricing-exam-text">
      <span className="pricing-exam-cloud">{cloud}</span>
      <span className="pricing-exam-name">{name}</span>
    </span>
  );
  if (until || !isExamOpen(slug)) {
    return (
      <div className="pricing-exam" data-still="">
        {words}
        <span className="pricing-exam-side">{until ? `Access until ${formatDay(until)}` : "Coming soon"}</span>
      </div>
    );
  }
  const toggle = (isWanted: boolean) => {
    if (!isWanted) return removeFromCart(slug);
    addToCart(slug);
    bumpBadge();
  };
  return (
    <Checkbox.Root checked={isIn} onCheckedChange={toggle} className="pricing-exam">
      <span className="pricing-exam-box" aria-hidden="true">
        <CheckIcon />
      </span>
      {words}
      <span className="pricing-exam-side pricing-exam-price">{formatPrice(price, currency)}</span>
    </Checkbox.Root>
  );
}

/**
 * The Full access card's exams and its button (two cells of the card's subgrid). Every exam is a product: ticking one puts
 * it in the cart, and the button shows the total. Cart and access arrive after hydration, in slots of fixed height.
 */
export function FullControls() {
  const { items, count } = useCart();
  const access = useAccess();
  const canBuy = products.some(({ slug }) => isExamOpen(slug) && !access[slug]);
  const total = formatPrice(items.reduce((sum, { price }) => sum + price, 0), products[0].currency);

  return (
    <>
      <div role="group" aria-labelledby="pricing-picker-label" className="pricing-picker">
        <p id="pricing-picker-label" className="pricing-picker-label">
          Choose your exams
        </p>
        <div className="pricing-exams">
          {products.map((product) => (
            <ExamRow key={product.slug} product={product} until={access[product.slug]} />
          ))}
        </div>
      </div>

      <div className="pricing-action">
        {count > 0 ? (
          <button type="button" className="pricing-button pricing-button-mint" onClick={openCart}>
            <span className="pricing-button-row">
              <CartIcon className="pricing-cart-icon" />
              View cart · {total}
            </span>
          </button>
        ) : canBuy ? (
          <p className="pricing-signed-in">Tick an exam to add it to your cart</p>
        ) : (
          <Link href="/home" className="pricing-button pricing-button-outline">
            Go to home
          </Link>
        )}
      </div>
    </>
  );
}
