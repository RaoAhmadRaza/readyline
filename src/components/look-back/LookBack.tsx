"use client";

import "./look-back.css";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { isPageArrow } from "@/components/question/logic";
import { ReportHost } from "@/components/report/ReportHost";
import { Filters } from "./Filters";
import { changeFilter, countsOf, countWords, emptyWords, filterRows, parseView, placeWords, questionTitle, stateWords, viewQuery, type View } from "./logic";
import { QuestionList } from "./QuestionList";
import { ReviewAnswer, Waiting } from "./ReviewAnswer";
import type { ReviewQuestion, ReviewRow, ReviewSection } from "./types";
import { useReview } from "./useReview";

const WIDE = "(min-width: 1024px)";
const TEXT_ENTRY = "input:not([type='radio'], [type='checkbox']), textarea, select, [contenteditable]:not([contenteditable='false'])";
/** Not one on a page the learner left: Next keeps those in memory, hidden. */
const isDialogShown = () => [...document.querySelectorAll("[role='dialog']")].some((dialog) => dialog.getClientRects().length > 0);

function subscribeWide(listener: () => void) {
  const query = matchMedia(WIDE);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}

type Props = {
  attempt: string;
  /** 2 → "Mock 2" */
  mock: number;
  resultHref: string;
  sections: ReviewSection[];
  rows: ReviewRow[];
  /** The question the address opens, so it is there from the start. The browser asks for the others. */
  first: ReviewQuestion | null;
};

/** Every question of a finished mock. The address holds the filter and the open question. */
export function LookBack({ attempt, mock, resultHref, sections, rows, first }: Props) {
  const params = useSearchParams();
  const view = parseView({ show: params.get("show"), section: params.get("section"), q: params.get("q") }, rows, sections);
  const listed = filterRows(rows, view);
  const index = Math.max(0, listed.findIndex(({ n }) => n === view.q));
  const current = listed.at(index) ?? null;
  const n = current?.n ?? null;
  const isOpen = view.q !== null;
  const { question, waitsFor, retry } = useReview(attempt, first, n, listed.at(index + 1)?.n ?? null);
  /** Side by side. Below that, the question takes the place of the list. */
  const isWide = useSyncExternalStore(subscribeWide, () => matchMedia(WIDE).matches, () => true);

  const [announcement, setAnnouncement] = useState("");
  const list = useRef<HTMLElement>(null);
  const panel = useRef<HTMLElement>(null);
  const listScroll = useRef(0);

  // ---------- The address. Only opening a question from the phone's list adds a step, so Back returns to the list.
  function goTo(next: View, isStep = false) {
    const url = `${window.location.pathname}${viewQuery(next, rows)}`;
    if (isStep) return window.history.pushState({ isFromList: true }, "", url);
    window.history.replaceState({ isFromList: window.history.state?.isFromList === true }, "", url);
  }
  const say = (row: ReviewRow) => setAnnouncement(`${questionTitle(row.n, rows.length)}, ${stateWords(row.state, row.isFlagged)}.`);
  function open(row: ReviewRow) {
    if (!isWide) listScroll.current = window.scrollY;
    if (isWide) say(row); // on a phone the focus goes to the question, which says it
    goTo({ ...view, q: row.n }, !isWide);
  }
  function move(step: 1 | -1) {
    const row = index + step < 0 ? undefined : listed.at(index + step);
    if (!row) return;
    say(row);
    goTo({ ...view, q: row.n });
  }
  function toList() {
    if (window.history.state?.isFromList) window.history.back();
    else goTo({ ...view, q: null });
  }
  function filter(change: Partial<Pick<View, "show" | "section">>) {
    const next = changeFilter(view, change, rows);
    setAnnouncement(`${countWords(filterRows(rows, next).length)}.`);
    goTo(next);
  }

  // ---------- Where the page and the focus go when the question changes
  const before = useRef({ n, isOpen });
  const afterChange = useEffectEvent(() => {
    const last = before.current;
    before.current = { n, isOpen };
    const row = (number: number | null) => list.current?.querySelector<HTMLElement>(`[data-n="${number}"]`);
    keepInView(list.current, row(n));
    if (last.n === n && last.isOpen === isOpen) return;
    if (isWide) {
      const isAbove = panel.current && panel.current.getBoundingClientRect().top < 0;
      if (isAbove) panel.current?.scrollIntoView({ block: "start" });
    } else if (isOpen) {
      window.scrollTo(0, 0);
      if (!last.isOpen) panel.current?.focus({ preventScroll: true });
    } else if (last.isOpen) {
      window.scrollTo(0, listScroll.current);
      row(last.n)?.focus({ preventScroll: true });
      row(last.n)?.scrollIntoView({ block: "nearest" });
    }
  });
  useLayoutEffect(() => afterChange(), [n, isOpen, view.show, view.section]);

  // ---------- Left and right
  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (!isPageArrow(event) || !panel.current?.getClientRects().length) return; // the phone's list has no open question
    const target = event.target instanceof HTMLElement ? event.target : document.body;
    if (isDialogShown() || target.closest(TEXT_ENTRY)) return;
    // The card marks the arrows with preventDefault, so `defaultPrevented` says nothing about whether to act.
    event.preventDefault();
    if (!event.repeat) move(event.key === "ArrowRight" ? 1 : -1);
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKey(event);
    document.addEventListener("keydown", listener);
    return () => document.removeEventListener("keydown", listener);
  }, []);

  const { wrong, blank } = countsOf(rows);
  const isNothingLost = wrong + blank === 0 && view.show === "all" && view.section === null;
  const title = n === null ? "" : questionTitle(n, rows.length);

  return (
    <main className="look-back" data-open={isOpen || undefined}>
      <div className="look-back-in">
        <Link href={resultHref} className="look-back-back">
          <span aria-hidden="true">← </span>Back to result
        </Link>
        <h1 className="look-back-title">
          Mock {mock}: all {rows.length} questions
        </h1>
        <Filters view={view} counts={countsOf(rows, view.section)} sections={sections} onChange={filter} />
        {isNothingLost && <p className="look-back-nothing">Nothing wrong in this mock.</p>}
        {current === null ? (
          <div className="look-back-empty">
            <p>{emptyWords(view.show, sections.find(({ slug }) => slug === view.section)?.name)}</p>
            <button type="button" className="look-back-button look-back-line" onClick={() => filter({ show: "all", section: null })}>
              Show all
            </button>
          </div>
        ) : (
          <div className="look-back-columns">
            <QuestionList ref={list} rows={listed} sections={sections} open={isWide ? n : null} onOpen={open} />
            <section ref={panel} className="look-back-panel" tabIndex={-1} aria-label={`${title}, ${stateWords(current.state, current.isFlagged)}`}>
              <button type="button" className="look-back-all" onClick={toList}>
                <span aria-hidden="true">← </span>All questions
              </button>
              <div className="look-back-question">
                {question ? <ReviewAnswer key={n} title={title} review={question} /> : <Waiting key={n} title={title} waitsFor={waitsFor} onRetry={retry} />}
              </div>
              <div className="look-back-moves">
                <button type="button" className="look-back-button look-back-line" aria-disabled={index === 0 || undefined} onClick={() => move(-1)}>
                  Previous
                </button>
                <span>{placeWords(index, listed.length, view.show)}</span>
                <button type="button" className="look-back-button" aria-disabled={index === listed.length - 1 || undefined} onClick={() => move(1)}>
                  Next
                </button>
              </div>
            </section>
          </div>
        )}
        <p className="look-back-small">Independent. Not affiliated with Salesforce.</p>
      </div>
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
      <ReportHost />
    </main>
  );
}

/** Scrolls the list, never the page. */
function keepInView(list: HTMLElement | null, row: HTMLElement | null | undefined) {
  if (!list || !row) return;
  const [box, line] = [list.getBoundingClientRect(), row.getBoundingClientRect()];
  if (line.top < box.top) list.scrollTop -= box.top - line.top;
  else if (line.bottom > box.bottom) list.scrollTop += line.bottom - box.bottom;
}
