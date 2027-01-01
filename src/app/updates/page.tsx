import type { Metadata } from "next";
import { SiteShell } from "@/components/site-shell/SiteShell";
import { UpdatesPage } from "@/components/trustpages/UpdatesPage";
import { SITE_URL } from "@/data/examCards";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Updates after each Salesforce release | Readyline",
  description: "What we changed after each Salesforce release and exam update, with counts from our question bank.",
  alternates: { canonical: "/updates", types: { "application/rss+xml": "/updates.xml" } },
};

export default function Page() {
  return (
    <SiteShell>
      <UpdatesPage />
    </SiteShell>
  );
}
