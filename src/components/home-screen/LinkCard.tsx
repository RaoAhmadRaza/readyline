import type { ReactNode } from "react";
import { GoLink } from "./GoLink";
import { ArrowIcon } from "./icons";

type LinkCardProps = { href: string; label?: string; icon?: ReactNode; children: ReactNode };

/** One line that opens one page. */
export const LinkCard = ({ href, label, icon, children }: LinkCardProps) => (
  <GoLink href={href} className="hs-card hs-link-card">
    {label && <h2 className="hs-label">{label}</h2>}
    <span className="hs-link-row">
      {icon && <span className="hs-task-icon">{icon}</span>}
      <span className="hs-link-text">{children}</span>
      <ArrowIcon />
    </span>
  </GoLink>
);
