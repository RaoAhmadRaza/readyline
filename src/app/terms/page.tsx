import type { Metadata } from "next";
import { TermsPage } from "@/components/legal/LegalPages";
import { terms } from "@/components/legal/load";
import { SiteShell } from "@/components/site-shell/SiteShell";
import { SITE_URL } from "@/data/examCards";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Terms | Readyline",
  description: terms.summary,
  alternates: { canonical: "/terms" },
};

export default function Page() {
  return (
    <SiteShell>
      <TermsPage />
    </SiteShell>
  );
}
