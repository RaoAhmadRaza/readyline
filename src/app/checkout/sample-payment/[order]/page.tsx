import "@/components/checkout/checkout.css";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { checkoutPath, inWords, money } from "@/components/checkout/logic";
import { getOrder, type SampleOutcome } from "@/mocks/checkout/orders";
import { currentAccount } from "@/mocks/learner";
import { hasSample } from "@/mocks/mock-exam/store";

export const metadata: Metadata = { title: "Sample payment | Readyline", robots: { index: false } };
export const instant = false;

const OUTCOMES: { value: SampleOutcome; label: string }[] = [
  { value: "paid", label: "Pay" },
  { value: "late", label: "Pay, confirmed after 45 seconds" },
  { value: "failed", label: "The payment fails" },
];

/** Stands in for the payment company's page until one is chosen. Development only, and never a card form. */
export default async function Page({ params }: PageProps<"/checkout/sample-payment/[order]">) {
  const account = hasSample() ? await currentAccount() : null;
  const order = account && getOrder(account.id, (await params).order);
  if (!order) notFound();
  if (order.status !== "open") redirect(`/checkout/done?order=${order.id}`);
  const { items, totalCents, currency, country } = order.quote;
  return (
    <main className="checkout">
      <div className="checkout-in">
        <section className="checkout-card checkout-message checkout-sample">
          <p className="checkout-tbc">Development only</p>
          <h1>Sample payment</h1>
          <p>
            The payment company&apos;s page will be here. No card is asked for and nothing is charged. {inWords(items.map(({ name }) => name))}: {money(totalCents, currency)}
          </p>
          <form method="post" action={`/api/checkout/${order.id}/sample`}>
            {OUTCOMES.map(({ value, label }) => (
              <button key={value} name="outcome" value={value} className="checkout-button" data-plain={value !== "paid" || undefined}>
                {label}
              </button>
            ))}
          </form>
          <Link href={`${checkoutPath(items.map(({ slug }) => slug), country)}${order.isSample ? "&sample=new" : ""}`} prefetch={false} className="checkout-link">
            Go back without paying
          </Link>
        </section>
      </div>
    </main>
  );
}
