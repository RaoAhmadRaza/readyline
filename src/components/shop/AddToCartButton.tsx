import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import type { Product } from "@/data/products";
import { prefersReducedMotion } from "@/lib/motion";
import { CartIcon } from "../cart/CartIcon";
import { addToCart, openCart, subscribeCart, useCart } from "../cart/cartStore";
import { flyToCart } from "../cart/flyToCart";
import { Flip, pick } from "../see-it-work/motion/setup";
import { Tick } from "./icons";

type Props = { product: Product; card: RefObject<HTMLElement | null> };

/** "Add to cart" turns into "In cart ✓", also when the product is added or removed somewhere else. */
export function AddToCartButton({ product: { slug, name, price }, card }: Props) {
  const isIn = useCart().has(slug);
  const button = useRef<HTMLButtonElement>(null);
  const before = useRef<Flip.FlipState>(undefined);
  const wasIn = useRef(isIn);

  // The store tells us before React repaints, which is the moment to note where the icon and label are.
  useEffect(
    () =>
      subscribeCart(() => {
        before.current = Flip.getState(pick(button.current!, "[data-morph]"));
      }),
    [],
  );

  useLayoutEffect(() => {
    if (wasIn.current === isIn) return;
    wasIn.current = isIn;
    if (!before.current || prefersReducedMotion()) return;
    Flip.from(before.current, { targets: pick(button.current!, "[data-morph]"), duration: 0.45, ease: "power3.out", simple: true, clearProps: "all" });
  }, [isIn]);

  const onClick = () => {
    if (isIn) return openCart();
    addToCart(slug);
    void flyToCart(card.current!.querySelector<HTMLElement>("[data-cover]")!);
  };

  return (
    <div data-button-pop>
      <button
        ref={button}
        type="button"
        data-magnetic="10"
        data-in={isIn || undefined}
        aria-label={isIn ? "In cart. Open cart" : `Add ${name} to cart, ${price} dollars`}
        className="pill shop-add"
        onClick={onClick}
      >
        <span data-morph data-flip-id={`${slug}-icon`} className="shop-add-icon">
          <CartIcon />
        </span>
        <span data-morph data-flip-id={`${slug}-label`} className="shop-add-label">
          <span key={String(isIn)}>{isIn ? "In cart" : "Add to cart"}</span>
        </span>
        {isIn && <Tick className="shop-add-tick" />}
      </button>
    </div>
  );
}
