"use client";

import { useEffect, useRef, useState } from "react";
import type { Token } from "@/components/reading/tokens.generated";
import { NOTE_MS } from "./CopyLink";
import { CopyIcon } from "./icons";
import { useSection } from "./SectionClient";

type Props = { file: string; source: string; tokens: Token[][] };

/** The worked example's editor. Tokens come highlighted from the build. Never wraps: wrapping changes what code means. */
export function CodeFigure({ file, source, tokens }: Props) {
  const { announce } = useSection();
  const scroller = useRef<HTMLPreElement>(null);
  const [hasMore, setHasMore] = useState(false);
  const [label, setLabel] = useState("Copy code");

  // A right-edge fade while more code is hidden to the right.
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

  useEffect(() => {
    if (label === "Copy code") return;
    const timer = setTimeout(() => setLabel("Copy code"), NOTE_MS);
    return () => clearTimeout(timer);
  }, [label]);

  const copy = () =>
    navigator.clipboard.writeText(source).then(
      () => {
        setLabel("Copied");
        announce("Copied");
      },
      () => setLabel("Couldn't copy"),
    );

  return (
    <figure className="gs-code">
      <figcaption className="gs-code-bar">
        <span className="gs-code-file">{file}</span>
        <button type="button" className="gs-code-copy" onClick={copy} aria-label={label === "Copy code" ? `Copy code from ${file}` : label}>
          <CopyIcon className="gs-code-copy-icon" />
          <span aria-hidden="true">{label}</span>
        </button>
      </figcaption>
      <div className="gs-code-frame" data-more={hasMore || undefined}>
        {/* Focusable so keyboard users can scroll it. */}
        <pre ref={scroller} role="region" tabIndex={0} aria-label={`Code, ${tokens.length} lines, ${file}`} className="gs-code-pre">
          <code>
            {tokens.map((line, i) => (
              <span key={i} className="gs-code-line">
                <span className="gs-code-num" aria-hidden="true">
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
