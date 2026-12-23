"use client";

import { useEffect, useState, useSyncExternalStore, type ComponentType } from "react";
import { flushSync } from "react-dom";
import { refreshReported, watchQueue } from "./device";
import type { ReportTarget } from "./logic";
import { bringCardUp } from "./placement";
import type { ReportDialogProps } from "./ReportDialog";

type Opening = { target: ReportTarget; trigger: HTMLElement };

let opening: Opening | null = null;
const listeners = new Set<() => void>();
const setOpening = (next: Opening | null) => {
  opening = next;
  listeners.forEach((listener) => listener());
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

/** Opens the page's one report dialog. The page needs a <ReportHost />. */
export function openReport(target: ReportTarget, trigger: HTMLElement) {
  bringCardUp(trigger);
  setOpening({ target, trigger });
}

/** Fetched once the page has settled, so a learner who goes offline later can still report. */
const PRELOAD_MS = 2_000;
const loadDialog = () => import("./ReportDialog").then((module) => module.ReportDialog);

/** One per page: loads the dialog when it's needed, and sends reports still waiting on this device. */
export function ReportHost() {
  const current = useSyncExternalStore(subscribe, () => opening, () => null);
  const [Dialog, setDialog] = useState<ComponentType<ReportDialogProps> | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const isNeeded = current !== null && Dialog === null;

  useEffect(() => watchQueue(), []);
  // Next keeps a left page alive but hidden: its dialog must not be waiting there on the way back.
  useEffect(
    () => () => {
      setOpening(null);
      refreshReported(); // left from "Thanks": the card still has to change
    },
    [],
  );

  useEffect(() => {
    const ready = (component: ComponentType<ReportDialogProps>) => {
      setHasFailed(false);
      setDialog(() => component);
    };
    if (isNeeded) {
      loadDialog().then(ready, () => {
        setHasFailed(true);
        setOpening(null);
      });
      return;
    }
    // A failed preload is tried again when Report is pressed.
    const timer = setTimeout(() => void loadDialog().then(ready, () => {}), PRELOAD_MS);
    return () => clearTimeout(timer);
  }, [isNeeded]);

  function onClosed(hasReported: boolean) {
    const trigger = current?.trigger;
    const place = trigger?.parentElement;
    flushSync(() => {
      if (hasReported) refreshReported();
      setOpening(null);
    });
    // The Report button has become "Reported", which takes the focus; a guide's or contact's button is still there.
    if (hasReported) (place?.querySelector<HTMLElement>(".qc-reported") ?? trigger)?.focus();
  }

  return (
    <>
      {current && Dialog && <Dialog target={current.target} trigger={current.trigger} onClosed={onClosed} />}
      {hasFailed && (
        <p role="alert" className="qc-report-failed">
          Couldn&apos;t open the report form. Check your connection and try again.
        </p>
      )}
    </>
  );
}
