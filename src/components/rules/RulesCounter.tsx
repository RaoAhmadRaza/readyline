import { rules } from "@/data/rules";
import { UnderlineScribble } from "../hero/CloudScribble";

/** "3 of 4 rules met" with a digit that rolls: GSAP drives `--rules-digit`, which starts at the example's count. */
export const RulesCounter = () => (
  <p data-counter aria-hidden="true" className="rules-counter">
    <span className="rules-digit">
      <span data-digit className="rules-digit-strip">
        {Array.from({ length: rules.length + 1 }, (_, n) => (
          <span key={n}>{n}</span>
        ))}
      </span>
    </span>{" "}
    of {rules.length} rules met
    <UnderlineScribble className="rules-underline" />
  </p>
);
