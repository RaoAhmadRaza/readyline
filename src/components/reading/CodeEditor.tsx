"use client";

import { useLayoutEffect, useRef, useState } from "react";
import type { CodeSample } from "@/data/codeSamples";
import { CartridgePill } from "./CartridgePill";
import { CopyButton } from "./CopyButton";
import { tokens } from "./tokens.generated";
import type { Walkthrough } from "./useWalkthrough";

type Props = {
  sample: CodeSample;
  /** Line notes stay locked until the question is answered. */
  isUnlocked: boolean;
  canHint: boolean;
  onHintSeen: () => void;
  walk: Walkthrough;
};

const noteId = (sample: CodeSample, line: number) => `reading-note-${sample.id}-${line}`;

export function CodeEditor({ sample, isUnlocked, canHint, onHintSeen, walk }: Props) {
  const body = useRef<HTMLDivElement>(null);
  const [pointed, setPointed] = useState<number | null>(null);
  const isWalking = walk.line !== null;
  const active = isUnlocked ? (walk.line ?? pointed) : null;
  const note = active === null ? null : sample.notes[active];

  // Wrapped lines make row heights uneven, so the note is placed from the line itself.
  useLayoutEffect(() => {
    if (active === null) return;
    const line = body.current!.querySelectorAll<HTMLElement>("[data-line]")[active];
    const code = line.offsetParent as HTMLElement;
    body.current!.style.setProperty("--note-top", `${code.offsetTop + line.offsetTop + line.offsetHeight}px`);
  }, [active]);

  return (
    <>
      <div data-bar className="reading-bar">
        <span aria-hidden="true" className="reading-dots">
          <i />
          <i />
          <i />
        </span>
        <span className="reading-file">
          <span data-file>{sample.file}</span>
        </span>
        <button type="button" data-ready={isUnlocked || undefined} className="reading-walk" onClick={walk.toggle}>
          {isWalking ? "Stop" : "Walk through"} <span aria-hidden="true">{isWalking ? "■" : "▶"}</span>
        </button>
        <CartridgePill />
        <span aria-hidden="true" data-on={isWalking || undefined} className="reading-progress" style={{ scale: `${walk.progress} 1` }} />
      </div>

      <div ref={body} data-hint={(canHint && !isUnlocked) || undefined} className="reading-body" onPointerLeave={canHint ? onHintSeen : undefined}>
        <p className="sr-only">
          {sample.language} code, {sample.file}
        </p>
        <pre className="reading-pre">
          <code>
            {tokens[sample.id].map((line, i) => (
              <span
                key={i}
                data-line
                data-active={active === i || undefined}
                className="reading-line"
                tabIndex={isUnlocked && sample.notes[i] ? 0 : undefined}
                aria-describedby={isUnlocked && sample.notes[i] ? noteId(sample, i) : undefined}
                onFocus={() => setPointed(i)}
                onBlur={() => setPointed(null)}
                onPointerEnter={(event) => event.pointerType === "mouse" && setPointed(i)}
                onPointerLeave={(event) => event.pointerType === "mouse" && setPointed(null)}
              >
                <span aria-hidden="true" className="reading-number">
                  <span data-number={i + 1} />
                </span>
                <span data-text className="reading-text">
                  {line.map(([text, kind], j) => (
                    <span key={j} data-kind={kind || undefined}>
                      {text}
                    </span>
                  ))}
                </span>
              </span>
            ))}
          </code>
          <span aria-hidden="true" data-caret className="reading-caret" />
        </pre>
        <CopyButton code={sample.code} />
        <p aria-hidden="true" className="reading-hint">
          Answer first to unlock line notes
        </p>
        <div aria-hidden="true" data-ready={isUnlocked || undefined} className="reading-note-slot">
          {note ? (
            <p key={active} className="reading-note">
              {note}
            </p>
          ) : (
            <p className="reading-note-empty">Tap a line to see its note.</p>
          )}
        </div>
      </div>

      <p aria-live="polite" className="sr-only">
        {walk.line !== null && `Line ${walk.line + 1}. ${sample.notes[walk.line]}`}
      </p>
      {isUnlocked &&
        sample.notes.map((text, i) => (
          <span key={i} hidden id={noteId(sample, i)}>
            {text}
          </span>
        ))}
    </>
  );
}
