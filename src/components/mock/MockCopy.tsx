import { Bolt } from "./icons";
import { KeyHints } from "./KeyHints";
import type { MockState } from "./mockDemo";

const LINES = ["60 questions.", "105 minutes.", "No pause."];

type Props = { state: MockState; onToggleConnection: () => void };

export const MockCopy = ({ state: { connection, phase }, onToggleConnection }: Props) => (
  <div data-copy className="mock-copy">
    <p data-eyebrow className="mock-eyebrow">
      FULL MOCK · PAID
    </p>
    <h2 id="mock-title" className="mock-title">
      {LINES.map((line) => (
        <span key={line} className="mock-title-line">
          <span data-line>{line} </span>
        </span>
      ))}
    </h2>
    <p data-body className="mock-text">
      Same rules as the real exam. Refresh or lose Wi-Fi and you&rsquo;re back on the same question.
    </p>
    <div data-pop>
      <button type="button" disabled={phase === "submitted"} aria-disabled={connection === "reconnecting" || undefined} className="mock-link mock-drop" onClick={onToggleConnection}>
        {connection === "online" ? (
          <>
            Try it: drop the connection <Bolt />
          </>
        ) : (
          "Bring it back"
        )}
      </button>
    </div>
    <KeyHints />
  </div>
);
