import { memo, useLayoutEffect, useRef, type CSSProperties } from "react";
import { Check, Cross } from "./icons";
import { pad, waveOrder, type Look } from "./mockDemo";
import { flip, isFlip } from "./motion/flip";

type Props = { n: number; look: Look; name: string; isCurrent: boolean; onOpen: (n: number) => void };

/** The results wave reads its delay from here, for ten columns and for the five on phones. */
const orderOf = (n: number) => ({ "--order-wide": waveOrder(n, 10), "--order-narrow": waveOrder(n, 5) }) as CSSProperties;

export const GridSquare = memo(function GridSquare({ n, look, name, isCurrent, onOpen }: Props) {
  const face = useRef<HTMLSpanElement>(null);
  const shown = useRef(look);

  useLayoutEffect(() => {
    if (isFlip(shown.current, look)) flip(face.current!);
    shown.current = look;
  }, [look]);

  return (
    <div role="gridcell">
      <button
        type="button"
        data-square={n}
        data-look={look}
        data-tip={`Q${pad(n)} · ${name}`}
        aria-label={`Question ${pad(n)}, ${name}`}
        aria-current={isCurrent || undefined}
        tabIndex={isCurrent ? 0 : -1}
        className="mock-square"
        style={orderOf(n)}
        onClick={() => onOpen(n)}
      >
        <span ref={face} className="mock-face">
          <span className="mock-number">{pad(n)}</span>
          {look === "correct" && <Check />}
          {look === "wrong" && <Cross />}
        </span>
      </button>
    </div>
  );
});
