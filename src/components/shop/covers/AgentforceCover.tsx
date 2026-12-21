import type { Product } from "@/data/products";
import { Tick } from "../icons";
import { CoverFrame, CoverLayer } from "./CoverFrame";

const CLOUDS = [
  { left: "-1%", top: "49%", width: "17%" },
  { left: "78%", top: "73%", width: "18%" },
];

export const AgentforceCover = ({ cloud, badge }: Pick<Product, "cloud"> & { badge?: Product["badge"] }) => (
  <CoverFrame tone="navy" clouds={CLOUDS} cloud={cloud} badge={badge && { ...badge, tilt: -6 }}>
    <CoverLayer depth={16} enter="pop" className="shop-bubble-layer">
      <div className="shop-bubble">
        <i />
        <i />
        <i />
      </div>
    </CoverLayer>
    <CoverLayer depth={10} enter="left" className="shop-scenario-layer">
      <div className="shop-scenario">
        <p>SCENARIO</p>
        <ul>
          <li data-lines="2" />
          <li />
          <li data-correct="">
            <span>
              Correct <Tick className="shop-correct-tick" />
            </span>
          </li>
          <li />
        </ul>
      </div>
    </CoverLayer>
  </CoverFrame>
);
