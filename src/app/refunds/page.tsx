import type { Metadata } from "next";
import { refunds } from "@/components/trustpages/load";
import { RefundsPage } from "@/components/trustpages/RefundsPage";
import { SITE_URL } from "@/data/examCards";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Refunds | Readyline",
  description: `${refunds.summary} How to ask, and how long it takes.`,
  alternates: { canonical: "/refunds" },
};

export default function Page() {
  return <RefundsPage />;
}
