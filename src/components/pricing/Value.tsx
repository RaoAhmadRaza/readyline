import type { FeatureValue } from "@/data/pricing";
import { TickIcon } from "./icons";
import { valueKind } from "./logic";

/** One feature value: tick, dash, pill or text. Icons carry hidden text. */
export function Value({ value, isStrong = false }: { value: FeatureValue; isStrong?: boolean }) {
  const kind = valueKind(value);
  if (kind === "yes") {
    return (
      <span className="pricing-tick">
        <TickIcon />
        <span className="sr-only">Included</span>
      </span>
    );
  }
  if (kind === "no") {
    return (
      <span className="pricing-dash">
        <span aria-hidden="true">—</span>
        <span className="sr-only">Not included</span>
      </span>
    );
  }
  if (kind === "pill") return <span className="pricing-pill">{value}</span>;
  return <span className="pricing-text" data-strong={isStrong || undefined}>{value}</span>;
}
