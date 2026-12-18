"use client";

import "./cart.css";
import Link from "next/link";
import { useEffect, useRef, type CSSProperties } from "react";
import { formatPrice, products, type Product } from "@/data/products";
import { closeCart, removeFromCart, useCart } from "./cartStore";
import { CartToast } from "./CartToast";
import { RollingNumber } from "./RollingNumber";

type RowProps = { product: Product; isIn: boolean; order: number; onRemove: () => void };

const Row = ({ product: { name, cloud, cover, price, currency, access }, isIn, order, onRemove }: RowProps) => (
  <li inert={!isIn} data-in={isIn || undefined} className="cart-row" style={{ "--order": order } as CSSProperties}>
    <div className="cart-row-clip">
      <div className="cart-item">
        <span aria-hidden="true" data-cover={cover} className="cart-thumb">
          <span>{cloud}</span>
        </span>
        <div className="min-w-0 flex-1">
          <p className="cart-item-name">{name}</p>
          <p className="cart-item-meta">
            {formatPrice(price, currency)} · {access}
          </p>
        </div>
        <button type="button" className="cart-icon-button" aria-label={`Remove ${name}`} onClick={onRemove}>
          ✕
        </button>
      </div>
    </div>
  </li>
);

/** The cart panel, its toast and its announcements. Render it once per page. The native dialog traps focus and handles Esc. */
export function CartDrawer() {
  const { items, count, isOpen, has, announcement } = useCart();
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const pressedBackdrop = useRef(false);
  const subtotal = items.reduce((sum, { price }) => sum + price, 0);
  const currency = products[0].currency;

  useEffect(() => {
    if (isOpen === dialog.current!.open) return;
    if (isOpen) dialog.current!.showModal();
    else dialog.current!.close();
  }, [isOpen]);

  const onClose = () => {
    closeCart();
    // The browser returns focus to the opener. "View cart" is gone if its product was removed, so fall back to the nav.
    const focused = document.activeElement;
    if (focused === document.body || dialog.current!.contains(focused)) document.querySelector<HTMLElement>("[data-cart-button]")?.focus({ preventScroll: true });
  };

  const onRemove = (slug: string) => {
    removeFromCart(slug);
    title.current!.focus(); // the button that had focus is folding away
  };

  return (
    <>
      <dialog
        ref={dialog}
        aria-labelledby="cart-title"
        data-lenis-prevent
        className="cart-drawer"
        onClose={onClose}
        // Selecting text in the panel and letting go over the backdrop must not close the cart.
        onPointerDown={({ target, currentTarget }) => {
          pressedBackdrop.current = target === currentTarget;
        }}
        onClick={({ target, currentTarget }) => pressedBackdrop.current && target === currentTarget && currentTarget.close()}
      >
        <div className="cart-panel">
          <header className="cart-head">
            <h2 ref={title} id="cart-title" tabIndex={-1} className="cart-title">
              Your cart
            </h2>
            <button type="button" className="cart-icon-button" aria-label="Close cart" onClick={closeCart}>
              ✕
            </button>
          </header>
          <div className="cart-body">
            {/* Every product has a row, folded shut until it is in the cart, so adding and removing both animate. */}
            <ul>
              {products.map((product, i) => (
                <Row key={product.slug} product={product} isIn={has(product.slug)} order={i} onRemove={() => onRemove(product.slug)} />
              ))}
            </ul>
            {count === 0 && (
              <div className="cart-empty">
                <p>Your cart is empty.</p>
                <Link href="/#guides" className="cart-link" onClick={closeCart}>
                  Pick an exam guide
                </Link>
              </div>
            )}
          </div>
          {count > 0 && (
            <footer className="cart-foot">
              <p className="cart-subtotal">
                <span>Subtotal</span>
                <span>
                  <span className="sr-only">{formatPrice(subtotal, currency)}</span>
                  <span aria-hidden="true">{formatPrice(0, currency).replace("0", "")}</span>
                  <RollingNumber value={subtotal} />
                </span>
              </p>
              <p className="cart-tax">Tax shown at checkout</p>
              <a href="/checkout" className="pill cart-checkout">
                <span className="relative">Checkout</span>
              </a>
              <button type="button" className="cart-link" onClick={closeCart}>
                Keep browsing
              </button>
            </footer>
          )}
        </div>
        <p role="status" className="sr-only">
          {isOpen && announcement}
        </p>
      </dialog>
      <CartToast />
      <p role="status" className="sr-only">
        {!isOpen && announcement}
      </p>
    </>
  );
}
