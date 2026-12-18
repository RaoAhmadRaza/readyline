"use client";

import "./faq.css";
import "./cards.css";
import "./responsive.css";
import { useRef, useState, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import { faq, SUPPORT_TEXT, VISIBLE_COUNT } from "@/data/faq";
import { gsap, prefersReducedMotion } from "@/lib/motion";
import { useIsLive } from "@/lib/useIsLive";
import { CloudShape } from "../hero/Clouds";
import { UnderlineScribble } from "../hero/CloudScribble";
import { Grain } from "../hero/Grain";
import { Sticker } from "../hero/Sticker";
import { AskBox } from "./AskBox";
import { FaqCard } from "./FaqCard";
import { OPEN_SECONDS, sweepMarkers } from "./motion/cards";
import { createSearch } from "./searchFaq";
import { SupportButton } from "./SupportButton";
import { useFaqMotion } from "./useFaqMotion";
import { useIdleFlip } from "./useIdleFlip";

const CLOUDS = [
  { left: "13.2%", top: "5.5%", width: "16.4%", seconds: 58 },
  { left: "22.3%", top: "91%", width: "13.4%", seconds: 66 },
  { left: "90.5%", top: "48%", width: "14%", seconds: 52 },
];

const searchFaq = createSearch(faq);
const HIDDEN_COUNT = faq.length - VISIBLE_COUNT;
const isHiddenItem = (index: number) => index >= VISIBLE_COUNT;

export function Faq() {
  const root = useRef<HTMLElement>(null);
  const isLive = useIsLive(root);
  const [matches, setMatches] = useState<number[]>();
  /** Who opened the other four. What a search opened, clearing the search closes. */
  const [openedBy, setOpenedBy] = useState<"visitor" | "search">();
  const [tapped, setTapped] = useState<number>();
  const isOpen = openedBy !== undefined;
  useFaqMotion(root, isOpen);
  const stopIdle = useIdleFlip(root, isLive);

  const ask = (text: string) => {
    const next = searchFaq(text);
    const isOpening = !isOpen && next?.some(isHiddenItem);
    setMatches(next);
    if (isOpening) setOpenedBy("search");
    if (!next && openedBy === "search") setOpenedBy(undefined);
    const fresh = next?.filter((index) => !matches?.includes(index) && !(isOpening && isHiddenItem(index)));
    if (fresh) sweepMarkers(root.current!, fresh);
  };

  /** Enter in the ask box goes to the best answer, or to the email link when there is none. */
  const goToBest = (text: string) => {
    const best = searchFaq(text)?.[0];
    const target = root.current!.querySelector<HTMLElement>(best === undefined ? "[data-ask-us]" : `[data-index="${best}"] a`);
    target?.focus({ preventScroll: true });
    const scroll = () => target?.closest("[data-cell]")?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "center" });
    // While the other four open, the page may not be long enough yet to scroll there.
    // Measured, because `gsap.isTweening` is still false in the tick that starts the tween.
    const more = root.current!.querySelector<HTMLElement>("[data-more]")!;
    const isGrowing = more.hasAttribute("data-open") && more.offsetHeight < (more.firstElementChild as HTMLElement).offsetHeight;
    // GSAP's clock, not setTimeout: it slows down with the cards when frames drop.
    gsap.delayedCall(isGrowing ? OPEN_SECONDS : 0, scroll);
  };

  const toggleMore = ({ detail }: MouseEvent) => {
    if (!isOpen) {
      flushSync(() => setOpenedBy("visitor"));
      const isKeyboard = detail === 0;
      // The new cards come before this button, so Tab would never reach them from here.
      if (isKeyboard) root.current!.querySelector<HTMLElement>("[data-more] a")!.focus({ preventScroll: true });
      return;
    }
    setOpenedBy(undefined);
    const visible = matches?.filter((index) => !isHiddenItem(index));
    setMatches(visible?.length ? visible : undefined); // the count never includes a closed card
    const cards = root.current!.querySelector("[data-cards]")!;
    if (cards.getBoundingClientRect().top < 0) cards.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth" });
  };

  const card = (index: number) => (
    <FaqCard
      key={faq[index].q}
      item={faq[index]}
      index={index}
      isTapped={tapped === index}
      match={matches && (matches[0] === index ? "best" : matches.includes(index) ? "yes" : "no")}
      onTap={() => setTapped(index)}
    />
  );

  return (
    <section ref={root} id="faq" aria-labelledby="faq-title" data-live={isLive || undefined} className="faq">
      <div aria-hidden="true" className="faq-clouds">
        {CLOUDS.map(({ seconds, left, top, width }) => (
          <div key={left} className="faq-cloud" style={{ animationDuration: `${seconds}s` }}>
            <CloudShape left={left} top={top} width={width} />
          </div>
        ))}
      </div>
      <div className="faq-layout">
        <div data-copy className="faq-copy">
          <p data-eyebrow className="faq-eyebrow">
            FAQ
          </p>
          <h2 id="faq-title" aria-label="Straight answers." data-title className="faq-title">
            <span aria-hidden="true">
              <span data-split>Straight</span>
              <br />
              <span className="faq-answers">
                <UnderlineScribble className="faq-underline" />
                <span data-split>answers.</span>
              </span>
            </span>
          </h2>
          <p data-rise className="faq-text">
            {SUPPORT_TEXT}
          </p>
          <AskBox matches={matches} onAsk={ask} onEnter={goToBest} />
          <SupportButton />
        </div>
        <div data-cards className="faq-cards" onPointerEnter={stopIdle} onFocus={stopIdle}>
          <div data-grid className="faq-grid">
            {faq.slice(0, VISIBLE_COUNT).map((_, i) => card(i))}
          </div>
          <div id="faq-more" data-more data-open={isOpen || undefined} inert={!isOpen} className="faq-more">
            <div className="faq-grid">{faq.slice(VISIBLE_COUNT).map((_, i) => card(i + VISIBLE_COUNT))}</div>
          </div>
          <div data-slap className="faq-slap">
            <Sticker className="faq-sticker" rest={-8} peeled={0}>
              <b className="faq-sticker-text">
                no small
                <br />
                print
              </b>
            </Sticker>
          </div>
          <div data-show className="faq-show">
            <button type="button" aria-expanded={isOpen} aria-controls="faq-more" className="faq-toggle" onClick={toggleMore}>
              <span data-open={isOpen || undefined} className="faq-roll">
                <span aria-hidden={isOpen}>Show {HIDDEN_COUNT} more</span>
                <span aria-hidden={!isOpen}>Show less</span>
              </span>
              <svg aria-hidden="true" viewBox="0 0 20 20" data-open={isOpen || undefined} className="faq-arrow">
                <path d="M10 3v13M4.500 10.500 10 16l5.500-5.500" />
              </svg>
            </button>
          </div>
        </div>
      </div>
      <Grain />
    </section>
  );
}
