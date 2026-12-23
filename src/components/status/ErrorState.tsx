"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useTransition } from "react";
import { SITE } from "@/config/site";
import { StatusPage } from "./StatusPage";
import { useErrorRef } from "./useErrorRef";

/** After this many failed tries, support is offered too. */
const TRIES_BEFORE_SUPPORT = 2;

/** Kept outside React: a failed try can mount this page again. Another page starts from zero. */
let tried = { pathname: "", count: 0 };

type Props = { error: unknown; onRetry: () => void };

export function ErrorState({ error, onRetry }: Props) {
  const pathname = usePathname() ?? "";
  const title = useRef<HTMLHeadingElement>(null);
  const errorRef = useErrorRef(error);
  const [isPending, startTransition] = useTransition();
  const tries = tried.pathname === pathname ? tried.count : 0;

  // The content was replaced under the reader: start them at the heading, and name the tab after what it shows.
  useEffect(() => {
    title.current?.focus();
    const previous = document.title;
    document.title = "Something went wrong | Readyline";
    return () => {
      document.title = previous;
    };
  }, []);

  const tryAgain = () => {
    tried = { pathname, count: tries + 1 };
    startTransition(onRetry);
  };

  const support = `mailto:${SITE.supportEmail}?subject=${encodeURIComponent(`Readyline error ${errorRef ?? ""}`.trim())}`;
  return (
    <StatusPage
      titleRef={title}
      lcd="Err"
      title="Something went wrong on our side."
      line="Your answers are safe."
      primary={{ label: "Try again", onClick: tryAgain, icon: "retry", isPending }}
      secondary={[{ label: "Go home", href: "/" }, ...(tries >= TRIES_BEFORE_SUPPORT ? [{ label: "Email support", href: support }] : [])]}
      errorRef={errorRef}
    />
  );
}
