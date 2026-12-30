import { Fragment } from "react";
import { splitAt, splitInlineCode } from "./logic";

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

/** The question's text with the words that decide it marked, once the answer is checked. */
export function QuestionText({ text, decidingWords }: { text: string; decidingWords?: string }) {
  const parts = decidingWords ? splitAt(text, decidingWords) : null;
  if (!parts) return <RichText text={text} />;
  return (
    <>
      <RichText text={parts[0]} />
      <mark className="qc-decides">
        <RichText text={parts[1]} />
      </mark>
      <RichText text={parts[2]} />
    </>
  );
}
