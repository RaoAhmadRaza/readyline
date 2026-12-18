import { useEffect, useRef } from "react";
import { CartIcon } from "./CartIcon";
import { countInWords, openCart, setToast, useCart } from "./cartStore";

const SHOW_MS = 4000;

/** Stands in for the cart button while the nav is scrolled away. Waits while the pointer or focus is on it. */
export function CartToast() {
  const { count, hasToast } = useCart();
  const toast = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!hasToast) return;
    const timer = window.setInterval(() => {
      if (!toast.current?.matches(":hover, :focus-visible")) setToast(false);
    }, SHOW_MS);
    return () => window.clearInterval(timer);
  }, [hasToast, count]);

  return (
    <button ref={toast} type="button" inert={!hasToast} data-open={hasToast || undefined} className="cart-toast" onClick={openCart}>
      <CartIcon />
      <span>
        <b>{countInWords(count)} in cart</b> View cart
      </span>
    </button>
  );
}
