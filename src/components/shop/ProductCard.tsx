import { useRef } from "react";
import { isExamOpen } from "@/data/exams/open";
import { formatPrice, type Product } from "@/data/products";
import { openCart, useCart } from "../cart/cartStore";
import { TipSlot } from "../home/TipSlot";
import { AddToCartButton } from "./AddToCartButton";
import { AgentforceCover } from "./covers/AgentforceCover";
import { B2CCover } from "./covers/B2CCover";
import { InsideGrid } from "./InsideGrid";

const COVERS = { b2c: B2CCover, agentforce: AgentforceCover };

export function ProductCard({ product }: { product: Product }) {
  const { slug, cloud, badge, cover, name, meta, inside, price, currency, access } = product;
  const card = useRef<HTMLElement>(null);
  const isIn = useCart().has(slug);
  const Cover = COVERS[cover];

  return (
    <article ref={card} aria-labelledby={`guide-${slug}`} className="shop-card">
      <Cover cloud={cloud} badge={badge} />
      <div className="shop-card-text">
        <h3 id={`guide-${slug}`} className="shop-name">
          {name}
        </h3>
        <p className="sr-only">
          {cloud.toLowerCase()}. {badge.text}.
        </p>
        <p className="shop-meta">{meta}</p>
        <InsideGrid inside={inside} slug={slug} />
        <div className="shop-buy">
          <div className="shop-price-row">
            <TipSlot id={`${slug}-tax`} tip="Tax shown before you pay · 14-day refund" at={0.2}>
              <button type="button" aria-describedby={`${slug}-tax`} data-price={price} className="shop-price">
                {formatPrice(price, currency)}
              </button>
            </TipSlot>
            <p className="shop-terms">
              one payment <br />
              {access} access
            </p>
          </div>
          {isExamOpen(slug) ? (
            <AddToCartButton product={product} card={card} />
          ) : (
            <p data-button-pop className="pill shop-add shop-soon">
              Coming soon
            </p>
          )}
          <div data-link className="shop-under-button">
            {isIn ? (
              <button type="button" className="shop-link" onClick={openCart}>
                View cart
              </button>
            ) : (
              <a href={`/exams/${slug}#check`} className="shop-link">
                Try 10 free questions <span aria-hidden="true">→</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
