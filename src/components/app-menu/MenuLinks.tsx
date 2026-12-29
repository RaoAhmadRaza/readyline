"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type MouseEvent } from "react";
import { ITEM_ICON } from "./icons";
import { countText, itemHref, ITEMS, placeOf, type ItemKey } from "./items";

type Props = { look: "bar" | "tabs"; exam: string; reviewsDue: number };

/** Reviews due. When the number changes it is a new element, so its pulse plays; not on first view. */
function ReviewCount({ count }: { count: number }) {
  const [first] = useState(count);
  if (count === 0) return null;
  return (
    <span key={count} className="menu-count" data-changed={count !== first || undefined} aria-hidden="true">
      {countText(count)}
    </span>
  );
}

const isPlainClick = (event: MouseEvent) => event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

/** The five items, as the desktop bar's pills or the phone's tabs. The pressed one lights up before its page arrives. */
export function MenuLinks({ look, exam, reviewsDue }: Props) {
  const pathname = usePathname();
  const [pressed, setPressed] = useState<{ item: ItemKey; from: string } | null>(null);
  const { item: current } = placeOf(pathname);
  // The page arrived: forget the press, or coming back here would light it again.
  if (pressed && pressed.from !== pathname) setPressed(null);
  const lit = pressed?.from === pathname ? pressed.item : current;

  return (
    <nav aria-label="Main" className={look === "bar" ? "menu-links" : "menu-tabs"}>
      {ITEMS.map(({ key, label }) => {
        const Icon = ITEM_ICON[key];
        const count = key === "practice" ? reviewsDue : 0;
        return (
          <Link
            key={key}
            href={itemHref(key, exam)}
            prefetch={false}
            className={look === "bar" ? "menu-link" : "menu-tab"}
            aria-current={key === current ? "page" : undefined}
            data-lit={key === lit || undefined}
            onClick={(event) => {
              if (isPlainClick(event)) setPressed({ item: key, from: pathname });
            }}
          >
            {look === "bar" ? (
              <>
                {label}
                <ReviewCount count={count} />
              </>
            ) : (
              <>
                <span className="menu-tab-icon">
                  <Icon />
                  <ReviewCount count={count} />
                </span>
                {label}
              </>
            )}
            {count > 0 && <span className="sr-only">, {count === 1 ? "1 review" : `${count} reviews`} due</span>}
          </Link>
        );
      })}
    </nav>
  );
}
