import "@/components/checkout/checkout.css";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { AppTopBar } from "@/components/app-bar/AppTopBar";
import { ACCESS_LENGTH, fullDate, money, PAYMENT_COMPANY } from "@/components/checkout/logic";
import { PrintButton } from "@/components/checkout/PrintButton";
import { Look } from "@/components/look/Look";
import { LEGAL } from "@/config/legal";
import { PRICING } from "@/config/pricing";
import { SITE_URL } from "@/data/exams/pages";
import { getReceipt } from "@/mocks/checkout/orders";
import { countryName } from "@/mocks/checkout/tax";
import { requireAccount } from "@/mocks/learner";

export const metadata: Metadata = { title: "Receipt | Readyline", robots: { index: false } };
export const instant = false;

const Fact = ({ name, children }: { name: string; children: ReactNode }) => (
  <div>
    <dt>{name}</dt>
    <dd>{children ?? <span className="checkout-tbc">To be added</span>}</dd>
  </div>
);

export default async function Page({ params }: PageProps<"/account/receipts/[id]">) {
  const receipt = getReceipt(await requireAccount(), (await params).id);
  if (!receipt) notFound();
  const { id, buyer, items, tax, totalCents, currency } = receipt;
  const date = fullDate(receipt.date);
  return (
    <>
      <Look />
      <AppTopBar backHref="/account" backLabel="Account" context="Receipt" contextNarrow="Receipt" />
      <main className="checkout checkout-receipt">
        <div className="checkout-in">
          <PrintButton />
          <article className="checkout-card checkout-sheet">
            <header>
              <h1>Receipt</h1>
              <dl className="checkout-number">
                <Fact name="Receipt number">
                  <strong>{id}</strong>
                </Fact>
                <Fact name="Date">{date}</Fact>
              </dl>
            </header>
            <div className="checkout-parties">
              <section>
                <h2>Seller</h2>
                <dl>
                  <Fact name="Company">{LEGAL.company.legalName}</Fact>
                  <Fact name="Address">{LEGAL.company.address}</Fact>
                  <Fact name="Tax number">{null /* the legal config has no field for it yet */}</Fact>
                </dl>
              </section>
              <section>
                <h2>Buyer</h2>
                <dl>
                  {buyer.name && <Fact name="Name">{buyer.name}</Fact>}
                  <Fact name="Email">{buyer.email}</Fact>
                  <Fact name="Country">{countryName(buyer.country)}</Fact>
                  {buyer.company && <Fact name="Company">{buyer.company.name}</Fact>}
                  {buyer.company?.address && <Fact name="Address">{buyer.company.address}</Fact>}
                  {buyer.company?.taxNumber && <Fact name="Tax number">{buyer.company.taxNumber}</Fact>}
                </dl>
              </section>
            </div>
            <dl className="checkout-lines">
              {items.map(({ slug, name, cents, until }) => (
                <div key={slug}>
                  <dt>
                    <strong>{name}, full access</strong>
                    <span className="checkout-soft">{`${ACCESS_LENGTH}, until ${fullDate(until)}`}</span>
                  </dt>
                  <dd>{money(cents, currency)}</dd>
                </div>
              ))}
              <div>
                <dt>{tax.name}</dt>
                <dd>{money(tax.cents, currency)}</dd>
              </div>
              <div className="checkout-paid">
                <dt>Total paid</dt>
                <dd>{money(totalCents, currency)}</dd>
              </div>
            </dl>
            <div className="checkout-how">
              <p>
                <strong>How it was paid:</strong> card, through {PAYMENT_COMPANY}, on {date}.
              </p>
              {!PRICING.renews && <p className="checkout-soft">One payment. Nothing renews.</p>}
            </div>
            <footer>
              <span>{new URL(SITE_URL).host}</span>
              <span>Not affiliated with Salesforce.</span>
            </footer>
          </article>
        </div>
      </main>
    </>
  );
}
