"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { SLOW_AFTER_MS } from "./logic";

const ASK_EVERY_MS = 3000;
const TIMEOUT_MS = 10_000;

/** Asks the server until it knows, also when a request fails: the payment is not in doubt, only the news about it. */
export function Waiting({ order, waitedMs }: { order: string | null; waitedMs: number }) {
  const router = useRouter();
  const [isSlow, setIsSlow] = useState(waitedMs >= SLOW_AFTER_MS);

  useEffect(() => {
    if (isSlow) return;
    const timer = setTimeout(() => setIsSlow(true), SLOW_AFTER_MS - waitedMs);
    return () => clearTimeout(timer);
  }, [isSlow, waitedMs]);

  useEffect(() => {
    if (!order) return;
    let timer: ReturnType<typeof setTimeout>;
    let isCurrent = true;
    const ask = async () => {
      const response = await fetch(`/api/checkout/${order}`, { cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) }).catch(() => null);
      const { status } = response?.ok ? ((await response.json().catch(() => ({}))) as { status?: string }) : {};
      if (!isCurrent) return;
      // Logged out meanwhile, or the news is there: the server draws the right page.
      if (response?.status === 401 || response?.status === 404 || (status && status !== "confirming")) router.refresh();
      timer = setTimeout(ask, ASK_EVERY_MS);
    };
    timer = setTimeout(ask, ASK_EVERY_MS);
    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [order, router]);

  return (
    <>
      <svg viewBox="0 0 44 44" className="checkout-ring" fill="none" strokeWidth="5" strokeLinecap="round" aria-hidden="true">
        <circle cx="22" cy="22" r="18" />
        <path d="M22 4a18 18 0 0 1 18 18" />
      </svg>
      {isSlow ? (
        <>
          <h1>This is taking longer than usual.</h1>
          <p>We&apos;ll email you. You won&apos;t be charged twice.</p>
          <Link href="/home" prefetch={false} className="checkout-button">
            Go to home
          </Link>
        </>
      ) : (
        <h1>Payment received. Opening your access…</h1>
      )}
    </>
  );
}
