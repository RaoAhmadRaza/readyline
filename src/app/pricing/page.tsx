import type { Metadata } from "next";
import { PricingPage } from "@/components/pricing/PricingPage";
import { SiteShell } from "@/components/site-shell/SiteShell";
import { SITE_URL } from "@/data/examCards";
import { PRICING_SEO } from "@/data/pricing";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: PRICING_SEO.title,
  description: PRICING_SEO.description,
  alternates: { canonical: "/pricing" },
  openGraph: { title: PRICING_SEO.title, description: PRICING_SEO.description, url: "/pricing" },
};

export default function Page() {
  return (
    <SiteShell>
      <PricingPage />
    </SiteShell>
  );
}
