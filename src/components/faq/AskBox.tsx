import { useEffect, useRef, useState, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { SUPPORT_EMAIL } from "@/data/faq";
import { matchNotice } from "./searchFaq";

const TYPING_PAUSE_MS = 120;

type Props = { matches?: number[]; onAsk: (text: string) => void; onEnter: (text: string) => void };

export function AskBox({ matches, onAsk, onEnter }: Props) {
  const [text, setText] = useState("");
  const timer = useRef<number>(undefined);
  const isUnanswered = matches?.length === 0;
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const type = (value: string) => {
    setText(value);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => onAsk(value), value ? TYPING_PAUSE_MS : 0);
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    window.clearTimeout(timer.current);
    flushSync(() => onAsk(text)); // the answer may be in a card that only opens now
    onEnter(text);
  };

  return (
    <form role="search" data-rise className="faq-ask" onSubmit={submit}>
      <div className="faq-field">
        <svg aria-hidden="true" viewBox="0 0 24 24" className="faq-search-icon">
          <circle cx="10.500" cy="10.500" r="6.500" />
          <path d="m15.500 15.500 5 5" />
        </svg>
        <input type="search" aria-label="Type your question" placeholder="Type your question…" autoComplete="off" enterKeyHint="search" value={text} className="faq-input" onChange={({ target }) => type(target.value)} />
      </div>
      {/* Its height is reserved, so a result never moves the button below. */}
      <div className="faq-result">
        <p role="status" className={isUnanswered ? "sr-only" : "faq-count"}>
          {matchNotice(matches)}
        </p>
        {isUnanswered && (
          <a data-ask-us href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(text.trim())}`} className="faq-bubble">
            No answer yet. <b>Ask us directly →</b>
          </a>
        )}
      </div>
    </form>
  );
}
