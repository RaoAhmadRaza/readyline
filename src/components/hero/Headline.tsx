import { CloudScribble } from "./CloudScribble";

/** The label carries the real text; the visible copy is split into characters, so it is hidden from screen readers. */
export const Headline = () => (
  <div data-scroll="headline">
    <div data-parallax="3">
      <h1 aria-label="Ready isn’t a feeling." data-group="headline" className="hero-headline">
        <span aria-hidden="true" data-intro data-early className="block">
          <span data-split className="block">
            Ready
          </span>
          <span className="block whitespace-nowrap">
            <span data-split>isn’t a</span>{" "}
            <span className="relative mr-[-0.13em] ml-[0.28em] inline-block">
              <span data-split>feeling.</span>
              <CloudScribble />
            </span>
          </span>
        </span>
      </h1>
    </div>
  </div>
);
