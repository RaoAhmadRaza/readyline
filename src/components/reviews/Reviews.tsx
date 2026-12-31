"use client";

import { Tabs } from "@base-ui/react/tabs";
import { useState } from "react";
import { ReportHost } from "@/components/report/ReportHost";
import { DueToday } from "./DueToday";
import { Mistakes } from "./Mistakes";
import { entryOf, Saved, type Removals } from "./Saved";
import type { ReviewsView, Tab } from "./types";
import { useRefreshOnReturn } from "./useRefreshOnReturn";

const NAMES: Record<Tab, string> = { due: "Due today", mistakes: "All mistakes", saved: "Saved" };

/** The tab lives in the address, so a refresh or a shared link opens the same one. No request: it works offline. */
function keepInAddress(tab: Tab) {
  const url = new URL(window.location.href);
  if (tab === "due") url.searchParams.delete("tab");
  else url.searchParams.set("tab", tab);
  window.history.replaceState(null, "", url);
}

export function Reviews({ view, firstTab }: { view: ReviewsView; firstTab: Tab }) {
  const { exam, due, mistakes, saved } = view;
  const [tab, setTab] = useState(firstTab);
  const [removals, setRemovals] = useState<Removals>({});
  useRefreshOnReturn();

  const counts: Record<Tab, number> = { ...view.counts, saved: saved.filter((row) => !removals[entryOf(row)]).length };
  const changeRemoval = (entry: string, state: "undo" | "gone" | null) =>
    setRemovals((all) => {
      const next = { ...all };
      if (state) next[entry] = state;
      else delete next[entry];
      return next;
    });

  return (
    <>
      <Tabs.Root
        value={tab}
        onValueChange={(next: Tab) => {
          setTab(next);
          keepInAddress(next);
        }}
      >
        <Tabs.List className="reviews-tabs" aria-label="Reviews" activateOnFocus>
          {(Object.keys(NAMES) as Tab[]).map((name) => (
            <Tabs.Tab key={name} value={name} className="reviews-tab">
              {NAMES[name]} {counts[name]}
            </Tabs.Tab>
          ))}
        </Tabs.List>
        <Tabs.Panel value="due" className="reviews-panel">
          <DueToday exam={exam} view={due} />
        </Tabs.Panel>
        <Tabs.Panel value="mistakes" className="reviews-panel">
          <Mistakes exam={exam} view={mistakes} />
        </Tabs.Panel>
        <Tabs.Panel value="saved" className="reviews-panel">
          <Saved exam={exam} rows={saved} removals={removals} onChange={changeRemoval} />
        </Tabs.Panel>
      </Tabs.Root>
      <ReportHost />
    </>
  );
}
