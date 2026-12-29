"use client";

import Link, { useLinkStatus } from "next/link";
import type { ComponentProps } from "react";

/** Keeps the pressed look until the next page is there. */
function Waiting() {
  const { pending } = useLinkStatus();
  return pending ? <span hidden data-waiting="" /> : null;
}

/** A link that stays pressed while the next page loads. */
export const GoLink = ({ children, className = "", ...link }: ComponentProps<typeof Link>) => (
  <Link prefetch={false} className={`hs-go ${className}`} {...link}>
    {children}
    <Waiting />
  </Link>
);
