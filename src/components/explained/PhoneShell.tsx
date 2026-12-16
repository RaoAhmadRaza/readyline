import type { ReactNode } from "react";
import { StatusIcons } from "./icons";

type Props = { name: "question" | "points"; children: ReactNode; sticker?: ReactNode };

/**
 * A phone in plain DOM. One wrapper per motion source, so none shares a transform:
 * box (size and perspective) > scroll > tilt (pointer) > body (rest pose and entrance).
 */
export const PhoneShell = ({ name, children, sticker }: Props) => (
  <div data-phone-box={name} className={`explained-phone explained-phone-${name}`}>
    <div className="explained-phone-fit">
      <div data-phone-scroll className="explained-3d">
        <div data-phone-tilt className="explained-3d">
          <div data-phone className="explained-phone-body">
            <span data-phone-shadow aria-hidden="true" className="explained-phone-shadow" />
            <div className="explained-phone-bezel">
              <div className="explained-phone-screen">
                <div aria-hidden="true" className="explained-status-bar">
                  9:41
                  <StatusIcons />
                </div>
                {children}
              </div>
            </div>
            {sticker}
          </div>
        </div>
      </div>
    </div>
  </div>
);
