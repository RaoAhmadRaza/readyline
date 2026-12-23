"use client";

import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { ReportDialogStub } from "@/components/question/ReportDialogStub";
import { useMarks, type Mark } from "./device";

export type TopicLink = { id: string; title: string; check: string | null };

type Section = {
  exam: string;
  topics: TopicLink[];
  /** The topic whose title most recently crossed the top 30% of the screen. */
  current: TopicLink;
  /** By check id. */
  marks: Record<string, Mark>;
  openReport: (ref: string) => void;
  /** Read out politely ("Copied"). */
  announce: (text: string) => void;
};

const SectionContext = createContext<Section | null>(null);

export function useSection() {
  const section = use(SectionContext);
  if (!section) throw new Error("useSection needs <SectionClient> above it");
  return section;
}

/** Scrolls to the topic in the address bar at once, moves focus to its title and flashes it (CSS, 2 s). */
function arrive() {
  const id = decodeURIComponent(window.location.hash.slice(1));
  const title = id ? document.getElementById(id) : null;
  if (!title?.matches("[data-topic]")) return;
  title.scrollIntoView({ block: "start", behavior: "instant" });
  title.focus({ preventScroll: true });
  title.removeAttribute("data-arrived");
  void title.offsetWidth; // restart the highlight when the same topic is visited twice
  title.setAttribute("data-arrived", "");
}

/** Holds the page's shared state. The topics themselves are server-rendered children. */
export function SectionClient({ exam, topics, children }: { exam: string; topics: TopicLink[]; children: ReactNode }) {
  const [currentId, setCurrentId] = useState(topics[0].id);
  const [reportRef, setReportRef] = useState<string | null>(null);
  const [said, setSaid] = useState("");
  const marks = useMarks(exam);

  useEffect(() => {
    const titles = topics.flatMap(({ id }) => document.getElementById(id) ?? []);
    // The observer fires when a title crosses the line at 30% of the screen, which is exactly when the current
    // topic changes; then the current topic is the last title above that line. The zone reaches far above the
    // screen (not the brief's "-0px 0px -70% 0px"), so a Page Down that carries a title past the top 30% in one
    // step still counts as a crossing.
    const update = () => {
      const line = window.innerHeight * 0.3;
      const above = titles.filter((title) => title.getBoundingClientRect().top < line);
      setCurrentId((above.at(-1) ?? titles[0]).id);
    };
    const observer = new IntersectionObserver(update, { rootMargin: "100000px 0px -70% 0px" });
    titles.forEach((title) => observer.observe(title));
    return () => observer.disconnect();
  }, [topics]);

  // Arrival from an explanation link: on load and on every hash change. On load it waits a frame, so the checked
  // cards restored above the topic (a re-render their layout effects schedule) already have their full height.
  useEffect(() => {
    const frame = requestAnimationFrame(arrive);
    window.addEventListener("hashchange", arrive);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", arrive);
    };
  }, []);

  const announce = useCallback((text: string) => {
    // Clearing first makes a repeated "Copied" read out again.
    setSaid("");
    requestAnimationFrame(() => setSaid(text));
  }, []);

  const value = useMemo(
    () => ({
      exam,
      topics,
      current: topics.find(({ id }) => id === currentId) ?? topics[0],
      marks,
      openReport: setReportRef,
      announce,
    }),
    [exam, topics, currentId, marks, announce],
  );

  return (
    <SectionContext value={value}>
      {children}
      <p className="sr-only" aria-live="polite">
        {said}
      </p>
      <ReportDialogStub questionRef={reportRef} onClose={() => setReportRef(null)} />
    </SectionContext>
  );
}
