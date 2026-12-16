import { Fragment } from "react";
import { TICKER_TERMS } from "./explained.data";
import { StarIcon } from "./icons";

/** Enough copies to cover a very wide screen while one copy scrolls away. */
const COPIES = 4;

export const Ticker = () => (
  <>
    <div aria-hidden="true" data-ticker className="explained-ticker">
      <div data-ticker-strip className="explained-ticker-strip">
        <div data-ticker-track className="explained-ticker-track">
          {Array.from({ length: COPIES }, (_, copy) => (
            <div key={copy} className="explained-ticker-copy">
              {TICKER_TERMS.map((term, i) => (
                <Fragment key={term}>
                  <span>{term}</span>
                  <span className="explained-star" style={{ animationDelay: `${i * -0.75}s` }}>
                    <StarIcon className="block w-full" />
                  </span>
                </Fragment>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
    <ul role="list" aria-label="Topics covered" className="sr-only">
      {TICKER_TERMS.map((term) => (
        <li key={term}>{term}</li>
      ))}
    </ul>
  </>
);
