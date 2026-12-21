"use client";

import { Dialog } from "@base-ui/react/dialog";
import { Tooltip } from "@base-ui/react/tooltip";
import { createContext, use, useCallback, useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { LinkIcon, ListIcon } from "./icons";

const NOTE_MS = 1500;

type Topic = { id: string; title: string };
type Shell = { topics: Topic[]; currentId: string | null; announce: (text: string) => void };

const ShellContext = createContext<Shell | null>(null);
const useShell = () => {
  const shell = use(ShellContext);
  if (!shell) throw new Error("Needs <TrustShell> above it");
  return shell;
};

/** Jumps to the anchor in the address bar at once, moves focus there and flashes it (CSS, 2 s). */
export function arrive() {
  const raw = window.location.hash.slice(1);
  let id = raw;
  try {
    id = decodeURIComponent(raw);
  } catch {
    // A malformed escape ("#%E0%A4%A") can't be one of our ids; use it as typed.
  }
  const target = id ? document.getElementById(id) : null;
  if (!target?.matches("[data-toc], [data-arrive]")) return;
  target.scrollIntoView({ block: "start", behavior: "instant" });
  target.focus({ preventScroll: true });
  target.removeAttribute("data-arrived");
  void target.offsetWidth; // restart the highlight when the same anchor is visited twice
  target.setAttribute("data-arrived", "");
}

/** The client half of every trust page: the contents list (desktop column or phone sheet), arrivals, copy-link. */
export function TrustShell({ topics: initialTopics, children }: { topics: Topic[]; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  /** Server-rendered from the page's sections, so the list is there before the script runs. */
  const [topics, setTopics] = useState(initialTopics);
  const [currentId, setCurrentId] = useState<string | null>(initialTopics[0]?.id ?? null);
  const [said, setSaid] = useState("");

  // The H2s are the contents. They can change (corrections are grouped by month after a filter), so watch them.
  useEffect(() => {
    const read = () => {
      const next = [...root.current!.querySelectorAll<HTMLElement>("h2[data-toc]")].map(({ id, textContent }) => ({ id, title: textContent ?? "" }));
      setTopics((was) => (JSON.stringify(was) === JSON.stringify(next) ? was : next));
    };
    read();
    const observer = new MutationObserver(read);
    observer.observe(root.current!, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const titles = topics.flatMap(({ id }) => document.getElementById(id) ?? []);
    // Current = the last H2 above the line at 30% of the screen. The zone reaches far above, so a long jump counts.
    const update = () => {
      const line = window.innerHeight * 0.3;
      const above = titles.filter((title) => title.getBoundingClientRect().top < line);
      setCurrentId((above.at(-1) ?? titles[0])?.id ?? null);
    };
    const observer = new IntersectionObserver(update, { rootMargin: "100000px 0px -70% 0px" });
    titles.forEach((title) => observer.observe(title));
    return () => observer.disconnect();
  }, [topics]);

  useEffect(() => {
    const frame = requestAnimationFrame(arrive);
    window.addEventListener("hashchange", arrive);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", arrive);
    };
  }, []);

  const announce = useCallback((text: string) => {
    setSaid(""); // clearing first makes a repeat read out again
    requestAnimationFrame(() => setSaid(text));
  }, []);

  return (
    <ShellContext value={{ topics, currentId, announce }}>
      <div ref={root} className="tp-body">
        <aside className="tp-aside">
          {topics.length > 0 && (
            <nav aria-label="On this page" className="tp-nav">
              <p className="tp-label" aria-hidden="true">
                On this page
              </p>
              <ContentsList />
            </nav>
          )}
        </aside>
        <div className="tp-read">{children}</div>
      </div>
      <p className="sr-only" aria-live="polite">
        {said}
      </p>
    </ShellContext>
  );
}

function ContentsList({ onPick }: { onPick?: (event: MouseEvent, id: string) => void }) {
  const { topics, currentId } = useShell();
  return (
    <ol className="tp-toc">
      {topics.map(({ id, title }) => (
        <li key={id}>
          <a href={`#${id}`} aria-current={id === currentId ? "location" : undefined} onClick={onPick && ((event) => onPick(event, id))}>
            {title}
          </a>
        </li>
      ))}
    </ol>
  );
}

/** Phone and high zoom: a button opens the same list in a bottom sheet. Opens instantly. */
export function ContentsSheet() {
  const { topics } = useShell();
  const [isOpen, setIsOpen] = useState(false);
  /** The anchor tapped in the sheet: the jump waits until the sheet has closed and unlocked scrolling. */
  const jumpTo = useRef<string | null>(null);

  const pick = (event: MouseEvent, id: string) => {
    event.preventDefault();
    jumpTo.current = id;
    setIsOpen(false);
  };

  const afterClose = (open: boolean) => {
    const id = jumpTo.current;
    if (open || !id) return;
    setTimeout(() => {
      jumpTo.current = null;
      if (window.location.hash === `#${id}`) window.dispatchEvent(new HashChangeEvent("hashchange"));
      else window.location.hash = id;
    }, 0);
  };

  if (topics.length === 0) return null;
  return (
    <Dialog.Root open={isOpen} onOpenChange={setIsOpen} onOpenChangeComplete={afterClose}>
      <Dialog.Trigger className="tp-contents-btn">
        <ListIcon className="tp-contents-icon" />
        Contents
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="tp-sheet-backdrop" />
        <Dialog.Popup className="tp-sheet" finalFocus={() => jumpTo.current === null}>
          <span className="tp-sheet-handle" aria-hidden="true" />
          <Dialog.Title className="tp-label tp-sheet-title">On this page</Dialog.Title>
          <ContentsList onPick={pick} />
          <Dialog.Close className="tp-sheet-close">Close</Dialog.Close>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** Copies this page's URL with the anchor. "Copy link" → "Link copied" for 1.5 s, read out politely. */
export function CopyLink({ id, label }: { id: string; label: string }) {
  const { announce } = useShell();
  const [isHovered, setIsHovered] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    if (!note) return;
    const timer = setTimeout(() => setNote(null), NOTE_MS);
    return () => clearTimeout(timer);
  }, [note]);

  // Through a promise, so a missing clipboard (an http:// address) lands in the failure branch too.
  const copy = () =>
    Promise.resolve()
      .then(() => navigator.clipboard.writeText(`${window.location.origin}${window.location.pathname}#${id}`))
      .then(
      () => {
        setNote("Link copied");
        announce("Link copied");
      },
      () => {
        setNote("Couldn't copy. Use the address bar.");
        announce("Couldn't copy the link");
      },
    );

  return (
    <Tooltip.Root open={isHovered || note !== null} onOpenChange={setIsHovered}>
      <Tooltip.Trigger
        delay={0}
        closeDelay={0}
        render={
          <button type="button" className="tp-copylink" aria-label={`Copy link to ${label}`} onClick={copy}>
            <LinkIcon className="tp-copylink-icon" />
          </button>
        }
      />
      <Tooltip.Portal>
        <Tooltip.Positioner side="top" sideOffset={8}>
          <Tooltip.Popup className="tp-tooltip">{note ?? "Copy link"}</Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

/** A section title other pages can link to (/method#ready). */
export function TrustH2({ id, children }: { id: string; children: string }) {
  return (
    <div className="tp-h2-row">
      <h2 id={id} className="tp-h2" data-toc="" tabIndex={-1}>
        {children}
      </h2>
      <CopyLink id={id} label={children} />
    </div>
  );
}
