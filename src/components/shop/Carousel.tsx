import type { KeyboardEvent, ReactNode, RefObject } from "react";
import type { Place } from "./motion/carousel";
import type { useCarousel } from "./useCarousel";

type Carousel = ReturnType<typeof useCarousel>["carousel"];
type Card = { id: string; isShown: boolean; content: ReactNode };
type Props = { viewport: RefObject<HTMLDivElement | null>; place: Place; carousel: Carousel; cards: Card[] };

const STEPS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1 };

export function Carousel({ viewport, place, carousel, cards }: Props) {
  const shown = cards.filter(({ isShown }) => isShown);

  const onKeyDown = (event: KeyboardEvent) => {
    const step = STEPS[event.key];
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return; // Alt+Left is the browser's Back
    if (!step || event.target instanceof HTMLInputElement) return; // radios and the email field use the arrows themselves
    event.preventDefault();
    carousel.current?.step(step);
  };

  return (
    <div role="region" aria-roledescription="carousel" aria-label="Exam guides" data-overflowing={place.last > 0 || undefined} className="shop-carousel">
      <div
        ref={viewport}
        tabIndex={place.last > 0 ? 0 : undefined}
        role="group"
        aria-label="Cards"
        className="shop-viewport"
        onKeyDown={onKeyDown}
        onFocus={({ target, currentTarget }) => target !== currentTarget && target.matches(":focus-visible") && carousel.current?.reveal(target)}
      >
        <div data-track className="shop-track">
          {cards.map(({ id, isShown, content }) => (
            <div key={id} data-cell data-flip-id={id} hidden={!isShown} role="group" aria-roledescription="slide" aria-label={`${shown.findIndex((card) => card.id === id) + 1} of ${shown.length}`} className="shop-cell">
              <div data-rise className="shop-rise">
                {content}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div aria-hidden="true" className="shop-progress">
        <span data-thumb />
      </div>
    </div>
  );
}
