import type { Product } from "@/data/products";
import { TipSlot } from "../home/TipSlot";
import { InsideIcon } from "./icons";

const COLUMN_AT = [0.16, 0.5, 0.84]; // keeps the outer bubbles on the card

export const InsideGrid = ({ inside, slug }: Pick<Product, "inside" | "slug">) => (
  <>
    <h4 className="shop-inside-title">What&apos;s inside</h4>
    <ul className="shop-inside">
      {inside.map(({ icon, label, tip }, i) => (
        <TipSlot key={icon} as="li" id={`${slug}-${icon}`} tip={tip} at={COLUMN_AT[i % 3]}>
          <button type="button" aria-describedby={`${slug}-${icon}`} className="shop-inside-item">
            <span className="shop-inside-icon">
              <InsideIcon name={icon} />
            </span>
            <span data-inside-label>{label}</span>
          </button>
        </TipSlot>
      ))}
    </ul>
  </>
);
