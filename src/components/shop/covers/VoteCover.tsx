import { CloudShape } from "../../hero/Clouds";
import { CoverFrame, CoverLayer } from "./CoverFrame";

const CLOUDS = [
  { left: "6%", top: "14%", width: "21%" },
  { left: "74%", top: "15%", width: "19%" },
];

export const VoteCover = () => (
  <CoverFrame tone="cyan" clouds={CLOUDS}>
    <CoverLayer depth={12} enter="grow" className="shop-question-layer">
      <div className="shop-question">
        <CloudShape left="0" top="0" width="100%" />
        <span data-drop>
          <span>?</span>
        </span>
      </div>
    </CoverLayer>
  </CoverFrame>
);
