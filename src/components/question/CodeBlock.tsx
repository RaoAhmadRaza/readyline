"use client";

import { useEffect, useRef, useState } from "react";
import type { QuestionPublic } from "./types";

type Code = NonNullable<QuestionPublic["code"]>;

/** Never wraps: wrapping changes what code means. A right-edge shadow shows while more is hidden. */
export function CodeBlock({ code }: { code: Code }) {
  const scroller = useRef<HTMLPreElement>(null);
  const [hasMore, setHasMore] = useState(false);
  const lines = code.tokens ?? code.source.split("\n").map((line) => [[line, ""] as const]);

  useEffect(() => {
    const el = scroller.current!;
    const update = () => setHasMore(el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
    update();
    el.addEventListener("scroll", update, { passive: true });
    const resize = new ResizeObserver(update);
    resize.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      resize.disconnect();
    };
  }, []);

  return (
    <figure className="qc-codeblock">
      {code.file && <figcaption className="qc-code-file">{code.file}</figcaption>}
      <div className="qc-code-frame" data-more={hasMore || undefined}>
        {/* Focusable so keyboard users can scroll it. */}
        <pre ref={scroller} role="region" tabIndex={0} aria-label={`Code, ${lines.length} lines`} className="qc-code">
          <code>
            {lines.map((line, i) => (
              <span key={i} className="qc-code-line">
                <span className="qc-code-num" aria-hidden="true">
                  {i + 1}
                </span>
                {line.map(([text, kind], j) => (
                  <span key={j} data-kind={kind || undefined}>
                    {text}
                  </span>
                ))}
                {"\n"}
              </span>
            ))}
          </code>
        </pre>
      </div>
    </figure>
  );
}
