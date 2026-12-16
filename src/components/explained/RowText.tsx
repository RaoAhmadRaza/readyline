import type { ReactNode } from "react";

type Props = { eyebrow: ReactNode; titleId: string; lines: ReactNode[]; body: string; children?: ReactNode };

export const RowText = ({ eyebrow, titleId, lines, body, children }: Props) => (
  <div className="explained-text">
    <p data-eyebrow className="explained-eyebrow">
      {eyebrow}
    </p>
    <h2 id={titleId} data-title className="explained-title">
      {lines.map((line, i) => (
        <span key={i} className="block">
          {typeof line === "string" ? <span data-split>{line}</span> : line}
        </span>
      ))}
    </h2>
    <p data-body className="explained-body">
      {body}
    </p>
    {children}
  </div>
);
