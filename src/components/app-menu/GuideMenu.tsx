"use client";

import "./menu.css";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { showLook, type LookSettings } from "@/components/look/lookSettings";
import { clearSignedInHint, useSignedInHint } from "@/lib/signedInHint";
import type { MenuLearner } from "@/mocks/learner";
import { lastLearner } from "./lastLearner";

// Guests never download the menu.
const AppMenu = dynamic(() => import("./AppMenu").then((module) => module.AppMenu), { ssr: false });

/** The menu on the study guide, whose pages are public and prebuilt: guests get nothing, learners the sky bar at first paint. */
export function GuideMenu() {
  const hasHint = useSignedInHint();
  const [learner, setLearner] = useState<MenuLearner | null | "none">(null);

  useEffect(() => {
    if (!hasHint) return;
    const request = new AbortController();
    fetch("/api/me", { signal: request.signal })
      .then(async (response) => {
        if (response.status === 401) {
          clearSignedInHint();
          lastLearner.set(null);
          setLearner("none");
          return;
        }
        if (!response.ok) throw new Error(`/api/me answered ${response.status}`);
        const me = (await response.json()) as { learner: MenuLearner; look: LookSettings };
        setLearner(me.learner);
        showLook(me.look);
      })
      .catch((error: unknown) => {
        if (!request.signal.aborted) console.error("[menu] couldn't load the menu", error);
      });
    return () => request.abort();
  }, [hasHint]);

  const shown = learner ?? (hasHint ? lastLearner.get() : null);
  return (
    <div className="menu-slot" data-in={hasHint && learner !== "none" ? "" : undefined} suppressHydrationWarning>
      {shown !== null && shown !== "none" && <AppMenu learner={shown} />}
    </div>
  );
}
