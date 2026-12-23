"use client";

import { CartIcon } from "@/components/cart/CartIcon";
import { addToCart, openCart, useCart } from "@/components/cart/cartStore";

/** Bumps the nav's cart badge once. CSS only: no fly animation on this page. */
const bumpBadge = () => {
  const badge = document.querySelector<HTMLElement>("[data-cart-button] .cart-badge");
  if (!badge) return;
  badge.removeAttribute("data-exam-bump");
  void badge.offsetWidth; // restart the keyframes on a second add
  badge.setAttribute("data-exam-bump", "");
  badge.addEventListener("animationend", () => badge.removeAttribute("data-exam-bump"), { once: true });
};

/** Both labels share one grid cell, so the button keeps its width when the label crossfades. */
export function AddToCart({ slug }: { slug: string }) {
  const { has } = useCart();
  const isIn = has(slug);

  const press = () => {
    if (isIn) return openCart();
    addToCart(slug);
    bumpBadge();
  };

  return (
    <button type="button" data-in={isIn || undefined} className="exam-btn exam-cart-btn" onClick={press}>
      <CartIcon />
      <span className="exam-cart-labels">
        <span aria-hidden={isIn}>Add to cart</span>
        <span aria-hidden={!isIn}>In cart ✓ · View cart</span>
      </span>
    </button>
  );
}
