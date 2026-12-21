import type { Product } from "@/data/products";
import { MiniSwitch } from "../../hero/ReadySwitch";
import { CoverFrame, CoverLayer } from "./CoverFrame";

const CLOUDS = [
  { left: "78%", top: "34%", width: "17%" },
  { left: "6%", top: "83%", width: "17%" },
];

export const B2CCover = ({ cloud, badge }: Pick<Product, "cloud"> & { badge?: Product["badge"] }) => (
  <CoverFrame tone="sky" clouds={CLOUDS} cloud={cloud} badge={badge && { ...badge, tilt: 6 }}>
    <CoverLayer depth={10} enter="left" className="shop-code-layer">
      <div className="shop-code">
        <p>
          <b>server</b>.<b>append</b>(<i>&apos;Show&apos;</i>,
        </p>
        <p>
          <b>function</b> (req, res, next) {"{"}
        </p>
        <p>{"  "}next();</p>
        <p>
          {"}"}
          <span className="shop-caret" />
        </p>
      </div>
    </CoverLayer>
    <CoverLayer depth={16} enter="bottom" className="shop-switch-layer">
      <MiniSwitch lcd="47/60" className="shop-switch" />
    </CoverLayer>
  </CoverFrame>
);
