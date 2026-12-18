import { lifecycle, LIVE_STAGE } from "@/data/trust";
import { prefersReducedMotion } from "@/lib/motion";
import { TipSlot } from "../home/TipSlot";
import { tipAt } from "./tipAt";

/** The path every question takes. On phones it scrolls sideways, and a tapped chip moves to the middle. */
export const LifecycleStrip = () => (
  <div data-lifecycle className="trust-life">
    <ol aria-label="Life of a question" className="trust-stages">
      {lifecycle.map(({ name, tip }, i) => (
        <TipSlot key={name} as="li" id={`trust-stage-${i}`} tip={tip} at={tipAt(i, lifecycle.length)} className="trust-stage">
          <button
            type="button"
            data-chip
            data-live-stage={name === LIVE_STAGE || undefined}
            aria-describedby={`trust-stage-${i}`}
            className="trust-chip"
            onClick={({ currentTarget }) => {
              const row = currentTarget.closest("ol")!;
              const { left, width } = currentTarget.getBoundingClientRect();
              row.scrollBy({ left: left + width / 2 - window.innerWidth / 2, behavior: prefersReducedMotion() ? "instant" : "smooth" });
            }}
          >
            {name}
          </button>
        </TipSlot>
      ))}
    </ol>
    <p data-caption className="trust-caption">
      Nothing is published with one pair of eyes.
    </p>
  </div>
);
