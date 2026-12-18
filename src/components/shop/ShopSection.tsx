"use client";

import "../hero/fan.css";
import "../home/cards.css";
import "./shop.css";
import "./cards.css";
import "./covers.css";
import "./vote.css";
import "./responsive.css";
import { useRef, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { products } from "@/data/products";
import { useIsLive } from "@/lib/useIsLive";
import { UnderlineScribble } from "../hero/CloudScribble";
import { CloudShape } from "../hero/Clouds";
import { Grain } from "../hero/Grain";
import { monoBold } from "../reading/font";
import { Carousel } from "./Carousel";
import { FilterPills } from "./FilterPills";
import { Arrow } from "./icons";
import { recordFilter } from "./motion/filter";
import { ProductCard } from "./ProductCard";
import { parseFilter, type Filter } from "./shop.logic";
import { useCarousel } from "./useCarousel";
import { useShopMotion } from "./useShopMotion";
import { VoteCard } from "./VoteCard";

const CLOUDS = [
  { left: "1.5%", top: "2.5%", width: "5.4%" },
  { left: "88.8%", top: "1%", width: "8.9%" },
  { left: "1.5%", top: "95%", width: "6.7%" },
  { left: "95.5%", top: "56%", width: "7%" },
];

const noSubscription = () => () => {};
const readFilter = () => parseFilter(window.location.search);

const writeFilter = (filter: Filter) => {
  const url = new URL(window.location.href);
  if (filter === "all") url.searchParams.delete("guides");
  else url.searchParams.set("guides", filter);
  window.history.replaceState(null, "", url);
};

export function ShopSection() {
  const root = useRef<HTMLElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const isLive = useIsLive(root);
  const linked = useSyncExternalStore<Filter>(noSubscription, readFilter, () => "all");
  const [chosen, setChosen] = useState<Filter>();
  const filter = chosen ?? linked;
  const { place, carousel } = useCarousel(viewport);
  useShopMotion(root);

  const choose = (next: Filter) => {
    if (next === filter) return;
    const play = recordFilter(root.current!);
    flushSync(() => setChosen(next)); // the new layout has to exist before it can be animated
    carousel.current?.measure("start");
    play();
    writeFilter(next);
  };

  const cards = [
    ...products.map((product) => ({ id: product.slug, isShown: filter === "all" || product.filter === filter, content: <ProductCard product={product} /> })),
    { id: "vote", isShown: true, content: <VoteCard /> },
  ];

  return (
    <section ref={root} id="guides" aria-labelledby="guides-title" data-live={isLive || undefined} className={`shop ${monoBold.variable}`}>
      <div aria-hidden="true" className="shop-sky">
        {CLOUDS.map((cloud) => (
          <CloudShape key={cloud.left + cloud.top} {...cloud} />
        ))}
      </div>
      <header data-head className="shop-head">
        <div>
          <p data-eyebrow className="shop-eyebrow">
            POPULAR GUIDES
          </p>
          <h2 id="guides-title" className="shop-title">
            <span data-split>Pick your exam </span>
            <span className="shop-underlined">
              <span data-split>guide.</span>
              <UnderlineScribble className="shop-underline" />
            </span>
          </h2>
          <p data-subline className="shop-subline">
            One payment per exam. 12 months of access. No renewal.
          </p>
        </div>
        <div className="shop-controls">
          <FilterPills active={filter} onChoose={choose} />
          <div data-shown={place.last > 0 || undefined} className="shop-arrows">
            <button type="button" data-pop aria-label="Previous guide" aria-disabled={place.index === 0} className="shop-arrow" onClick={() => carousel.current?.step(-1)}>
              <Arrow isBack />
            </button>
            <button type="button" data-pop aria-label="Next guide" aria-disabled={place.index === place.last} className="shop-arrow" data-next="" onClick={() => carousel.current?.step(1)}>
              <Arrow />
            </button>
          </div>
        </div>
      </header>
      <Carousel viewport={viewport} place={place} carousel={carousel} cards={cards} />
      <p data-footnote className="shop-footnote">
        Tax shown before you pay · refund within 14 days · no auto-renewal
      </p>
      <Grain />
    </section>
  );
}
