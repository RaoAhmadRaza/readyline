import { homeDemo } from "@/data/homeDemo";
import type { CSSProperties } from "react";
import { HomeCard } from "./HomeCard";
import { TipSlot } from "./TipSlot";

const { rules } = homeDemo;
const metRules = rules.filter((rule) => rule.met);
/** The unmet rule comes last, whatever its number, so the row reads "three done, one to go". */
const dots = [...metRules, ...rules.filter((rule) => !rule.met)];

/** Section 5 listens for this and opens the rule's row. The link alone still scrolls there. */
const openRule = (rule: number) => window.dispatchEvent(new CustomEvent("readyline:open-rule", { detail: { rule } }));

export const ReadyDotsCard = () => (
  <HomeCard id="ready" title="Am I ready?">
    <ul className="home-dots">
      {dots.map(({ n, met, text }, i) => (
        <TipSlot
          as="li"
          key={n}
          id={`home-rule-${n}`}
          at={(i + 0.5) / rules.length}
          holdsFirstTap
          tip={
            <>
              <b data-unmet={!met || undefined}>Rule {n}:</b> {text}
              {!met && ". Not met."}
            </>
          }
        >
          <a href="#rules" aria-describedby={`home-rule-${n}`} data-unmet={!met || undefined} className="home-dot" style={{ "--i": i } as CSSProperties} onClick={() => openRule(n)}>
            <i />
            <span className="sr-only">
              Rule {n}, {met ? "met" : "not met"}
            </span>
          </a>
        </TipSlot>
      ))}
    </ul>
    <p className="home-note">
      {metRules.length} of {rules.length} rules
    </p>
  </HomeCard>
);
