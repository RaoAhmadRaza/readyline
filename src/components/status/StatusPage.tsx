import type { ReactNode, Ref } from "react";
import { RetryIcon } from "@/components/explained/icons";
import { Sky } from "@/components/sky/Sky";
import { LcdTile, type LcdValue } from "./LcdTile";
import { STATUS_CSS } from "./statusCss";

type Primary = { label: string; href: string } | { label: string; onClick: () => void; icon?: "retry"; isPending?: boolean };

type Props = {
  lcd: LcdValue;
  title: string;
  line?: ReactNode;
  primary: Primary;
  secondary?: { label: string; href: string }[];
  /** Error pages: null while it's being worked out, so its line is kept free. */
  errorRef?: string | null;
  /** For the optional line figure (max 200 px tall). Decoration only. */
  illustration?: ReactNode;
  titleRef?: Ref<HTMLHeadingElement>;
};

function PrimaryAction({ primary }: { primary: Primary }) {
  if ("href" in primary) {
    return (
      <a href={primary.href} className="status-primary">
        {primary.label}
      </a>
    );
  }
  const { label, onClick, icon, isPending = false } = primary;
  return (
    <button type="button" className="status-primary" aria-busy={isPending || undefined} aria-disabled={isPending || undefined} onClick={() => !isPending && onClick()}>
      {icon === "retry" && <RetryIcon />}
      {isPending ? "Trying…" : label}
    </button>
  );
}

/** Says what happened in one sentence and offers one way forward. The 404, error and maintenance pages. */
export const StatusPage = ({ lcd, title, line, primary, secondary = [], errorRef, illustration = null, titleRef }: Props) => (
  <div className="status">
    <style href="readyline-status" precedence="medium">
      {STATUS_CSS}
    </style>
    <Sky tone="quiet" />
    <div className="status-col">
      {illustration && (
        <div aria-hidden="true" className="status-figure">
          {illustration}
        </div>
      )}
      <LcdTile value={lcd} />
      <h1 ref={titleRef} tabIndex={-1} className="status-title">
        {title}
      </h1>
      {line && <p className="status-line">{line}</p>}
      <PrimaryAction primary={primary} />
      {secondary.length > 0 && (
        <ul className="status-links">
          {secondary.map(({ label, href }) => (
            <li key={label}>
              <a href={href}>{label}</a>
            </li>
          ))}
        </ul>
      )}
      {errorRef !== undefined && <p className="status-ref">{errorRef && `Ref: ${errorRef}`}</p>}
    </div>
  </div>
);
