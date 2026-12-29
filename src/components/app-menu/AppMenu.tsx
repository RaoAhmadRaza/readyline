"use client";

import "./menu.css";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type MouseEvent } from "react";
import { useKeyboardOpen } from "@/components/plan/hooks";
import { EXAM_COOKIE, EXAM_COOKIE_MAX_AGE_S } from "@/config/cookies";
import { isSignedInHint } from "@/lib/signedInHint";
import { useReloadOnReturn } from "@/lib/useReloadOnReturn";
import type { MenuLearner } from "@/mocks/learner";
import { DesktopBar } from "./DesktopBar";
import { CONTENT_ID, itemHref, placeOf } from "./items";
import { lastLearner } from "./lastLearner";
import { MenuLinks } from "./MenuLinks";
import { PhoneTop } from "./PhoneTop";
import { WelcomeToast } from "./WelcomeToast";

const isSignedOutHint = () => !isSignedInHint();

const rememberExam = (slug: string) => {
  document.cookie = `${EXAM_COOKIE}=${slug}; path=/; max-age=${EXAM_COOKIE_MAX_AGE_S}; samesite=lax`;
};

/** Next keeps the last pages hidden in the document, with their own content areas: go to the one on screen. */
function skipToContent(event: MouseEvent) {
  event.preventDefault();
  const areas = [...document.querySelectorAll<HTMLElement>(`#${CONTENT_ID}`)];
  areas.find((area) => area.checkVisibility())?.focus();
}

/** Both menus. CSS shows one: the bar from 700 px, the top bar and tabs below. Pages never build or import this. */
export function AppMenu({ learner }: { learner: MenuLearner }) {
  const router = useRouter();
  const pathname = usePathname();
  const isKeyboardOpen = useKeyboardOpen();
  const [chosen, setChosen] = useState<string | null>(null);
  // Logged out in another tab, or Back after a log-out: the server sends it to the login.
  useReloadOnReturn(isSignedOutHint);

  useEffect(() => lastLearner.set(learner), [learner]);

  const { exams, reviewsDue } = learner;
  const place = placeOf(pathname);
  // The exam in the address first, so the menu always matches the page.
  const exam = exams.some(({ slug }) => slug === place.exam) ? place.exam! : (chosen ?? learner.activeExam);
  const onExam = (slug: string) => {
    if (slug === exam) return;
    rememberExam(slug);
    setChosen(slug);
    if (place.item && place.item !== "home") router.push(itemHref(place.item, slug));
    else router.refresh();
  };
  const parts = { learner, exam, onExam };

  return (
    <>
      <a href={`#${CONTENT_ID}`} className="menu-skip" onClick={skipToContent}>
        Skip to content
      </a>
      <DesktopBar {...parts} />
      <PhoneTop {...parts} />
      <div className="menu-tabs-bar" data-keyboard={isKeyboardOpen || undefined}>
        <MenuLinks look="tabs" exam={exam} reviewsDue={reviewsDue} />
      </div>
      <WelcomeToast />
    </>
  );
}
