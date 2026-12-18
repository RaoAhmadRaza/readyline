"use client";

import "./cart.css";
import { CartIcon } from "./CartIcon";
import { countInWords, openCart, useCart } from "./cartStore";
import { RollingNumber } from "./RollingNumber";

/** Opens the cart from the nav. The badge sits outside the button's box, so it never moves the nav. */
export function CartButton() {
  const { count, inFlight } = useCart();
  const landed = Math.max(0, count - inFlight);

  return (
    <button type="button" data-cart-button className="cart-button" aria-haspopup="dialog" aria-label={`Cart, ${countInWords(count)}`} onClick={openCart}>
      <CartIcon />
      <span data-shown={landed > 0 || undefined} className="cart-badge">
        <RollingNumber value={landed} />
      </span>
    </button>
  );
}
