import Link from "next/link";
import { CheckIcon } from "@/components/contact/icons";
import { maskEmail } from "@/lib/emailLink";
import { ClearCart } from "./ClearCart";
import { fullDate, inWords } from "./logic";
import type { Receipt } from "./types";
import { Waiting } from "./Waiting";

export type DoneView =
  | { kind: "waiting"; /** Null for a sample, which never ends. */ order: string | null; waitedMs: number }
  | { kind: "failed"; retry: string }
  | { kind: "paid"; receipt: Receipt; next: { href: string; label: string } };

/** One status region for all three, so the change from waiting to "You're in." is read out. */
export function Done({ view }: { view: DoneView }) {
  return (
    <section className="checkout-card checkout-message checkout-done" data-kind={view.kind}>
      <div role="status">
        {view.kind === "waiting" && <Waiting order={view.order} waitedMs={view.waitedMs} />}
        {view.kind === "failed" && (
          <>
            <h1>The payment didn&apos;t go through.</h1>
            <p>Nothing was charged.</p>
          </>
        )}
        {view.kind === "paid" && (
          <>
            <span className="checkout-tick">
              <CheckIcon />
            </span>
            <h1>You&apos;re in.</h1>
            <p>{accessWords(view.receipt)}</p>
          </>
        )}
      </div>
      {view.kind === "failed" && (
        <Link href={view.retry} prefetch={false} className="checkout-button">
          Try again
        </Link>
      )}
      {view.kind === "paid" && (
        <>
          <ClearCart exams={view.receipt.items.map(({ slug }) => slug)} />
          <Link href={view.next.href} prefetch={false} className="checkout-button">
            {view.next.label}
          </Link>
          <p className="checkout-sent">
            <span>Receipt sent to {maskEmail(view.receipt.buyer.email)}</span>{" "}
            <Link href={`/account/receipts/${view.receipt.id}`} prefetch={false} className="checkout-link">
              View receipt
            </Link>
          </p>
        </>
      )}
    </section>
  );
}

const accessWords = ({ items }: Receipt) => `Full access to ${inWords(items.map(({ name }) => name))} until ${fullDate(items[0].until)}.`;
