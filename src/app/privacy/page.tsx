import type { Metadata } from "next";
import { PrivacyPage } from "@/components/legal/LegalPages";
import { privacy } from "@/components/legal/load";
import { SiteShell } from "@/components/site-shell/SiteShell";
import { SITE_URL } from "@/data/examCards";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Privacy | Readyline",
  description: privacy.summary,
  alternates: { canonical: "/privacy" },
};

export default function Page() {
  return (
    <SiteShell>
      <PrivacyPage />
    </SiteShell>
  );
}
