import { Fragment } from "react";
import { splitInlineCode } from "./logic";

/** Text with `code` spans shown in mono. */
export const RichText = ({ text }: { text: string }) =>
  splitInlineCode(text).map((part, i) =>
    part.isCode ? (
      <code key={i} className="qc-inline-code">
        {part.text}
      </code>
    ) : (
      <Fragment key={i}>{part.text}</Fragment>
    ),
  );
