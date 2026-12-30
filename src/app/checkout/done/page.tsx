import "@/components/checkout/checkout.css";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { AppTopBar } from "@/components/app-bar/AppTopBar";
import { Done, type DoneView } from "@/components/checkout/Done";
import { checkoutPath, NOTICE, SLOW_AFTER_MS } from "@/components/checkout/logic";
import { Look } from "@/components/look/Look";
import { loginPath, nextPath } from "@/lib/nextPath";
import type { Account } from "@/mocks/auth";
import { getOrder, getReceipt, sampleReceipt, type Order } from "@/mocks/checkout/orders";
import { currentAccount } from "@/mocks/learner";
import { nextStep } from "@/mocks/checkout/nextStep";
import { hasSample } from "@/mocks/mock-exam/store";

export const metadata: Metadata = { title: "Checkout | Readyline", robots: { index: false } };
export const instant = false;

const pathFor = ({ quote, isSample }: Order) => `${checkoutPath(quote.items.map(({ slug }) => slug), quote.country)}${isSample ? "&sample=new" : ""}`;

function viewOf(account: Account, order: Order): DoneView {
  if (order.status === "failed") return { kind: "failed", retry: pathFor(order) };
  if (order.status === "confirming") return { kind: "waiting", order: order.id, waitedMs: Date.now() - order.sentAt! };
  const receipt = getReceipt(account, order.receipt!)!;
  return { kind: "paid", receipt, next: nextStep(account, receipt) };
}

/** Each state without paying: ?sample=paid|waiting|slow|failed, on a development server only. */
function sampleView(account: Account, sample: unknown): DoneView | null {
  if (!hasSample()) return null;
  if (sample === "waiting") return { kind: "waiting", order: null, waitedMs: 0 };
  if (sample === "slow") return { kind: "waiting", order: null, waitedMs: SLOW_AFTER_MS };
  if (sample === "failed") return { kind: "failed", retry: "/checkout?exam=b2c-commerce-developer&sample=new" };
  const receipt = sample === "paid" ? sampleReceipt(account) : null;
  return receipt && { kind: "paid", receipt, next: nextStep(account, receipt) };
}

/** Opening this page opens nothing: it only shows what the server knows about the order. */
export default async function Page({ searchParams }: PageProps<"/checkout/done">) {
  const { order: id, sample } = await searchParams;
  const orderId = typeof id === "string" ? id : "";
  const account = await currentAccount();
  if (!account) redirect(loginPath(nextPath(`/checkout/done?order=${orderId}`)));
  let view = sampleView(account, sample);
  if (!view) {
    const order = getOrder(account.id, orderId);
    if (!order) notFound();
    if (order.status === "open") redirect(pathFor(order)); // came back without paying
    view = viewOf(account, order);
  }
  return (
    <>
      <Look />
      <AppTopBar backHref="/home" backLabel="Home" context="Checkout" contextNarrow="Checkout" />
      <main className="checkout">
        <div className="checkout-in">
          <Done view={view} />
          <p className="checkout-small">{NOTICE}</p>
        </div>
      </main>
    </>
  );
}
