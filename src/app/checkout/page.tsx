import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AppTopBar } from "@/components/app-bar/AppTopBar";
import { Checkout } from "@/components/checkout/Checkout";
import { fullDate } from "@/components/checkout/logic";
import { Look } from "@/components/look/Look";
import { isExamOpen } from "@/data/exams/open";
import { products } from "@/data/products";
import { boughtAccess, confirmingOrder, draftFor, quoteFor } from "@/mocks/checkout/orders";
import { COUNTRIES, countryName } from "@/mocks/checkout/tax";
import { currentAccount } from "@/mocks/learner";
import { hasSample } from "@/mocks/mock-exam/store";

export const metadata: Metadata = { title: "Checkout | Readyline", robots: { index: false } };
export const instant = false;

const SLUGS = products.map(({ slug }) => slug);
const SAMPLE_COUNTRY = "AE";

/**
 * `?exam=` names the exams, one each. Without it, the browser takes them from the cart.
 * `?sample=new|tax|guest` shows the sample learner before they paid, on a development server only.
 */
export default async function Page({ searchParams }: PageProps<"/checkout">) {
  const { exam, country, sample } = await searchParams;
  const account = await currentAccount();
  const confirming = account && confirmingOrder(account.id);
  if (confirming) redirect(`/checkout/done?order=${confirming.id}`);

  const sampleName = hasSample() && typeof sample === "string" ? sample : null;
  const isSample = sampleName === "new" || sampleName === "tax" || sampleName === "guest";
  const asked = SLUGS.filter((slug) => [exam].flat().includes(slug));
  const exams = asked.length > 0 ? asked : null;
  const learner = sampleName === "guest" ? null : account;

  const catalog = products.map(({ slug, name, price }) => {
    const access = learner && !isSample ? boughtAccess(learner, slug) : null;
    return { slug, name, cents: Math.round(price * 100), until: access && fullDate(access.until) };
  });
  const draft = learner && draftFor(learner.id, exams ?? SLUGS);
  const known = typeof country === "string" && countryName(country) ? country : isSample ? SAMPLE_COUNTRY : null;
  const toPay = catalog.filter(({ slug, until }) => exams?.includes(slug) && !until && isExamOpen(slug)).map(({ slug }) => slug);
  const from = draft?.country ?? known;
  const hasQuoteFailed = sampleName === "tax";
  return (
    <>
      <Look />
      <AppTopBar backHref={learner && exams?.length === 1 ? `/exams/${exams[0]}/mocks` : "/pricing"} backLabel="Back" context="Checkout" contextNarrow="Checkout" />
      <Checkout
        exams={exams}
        catalog={catalog}
        currency={products[0].currency}
        countries={COUNTRIES}
        country={known}
        quote={from && !hasQuoteFailed ? quoteFor(toPay, from) : null}
        hasQuoteFailed={hasQuoteFailed}
        isGuest={!learner}
        draft={draft}
        isSample={isSample}
      />
    </>
  );
}
